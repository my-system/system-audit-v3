/**
 * SENTINEL FRAUD ENGINE — Core Detection Algorithms
 * Production-ready TypeScript utilities (frontend mock + backend-ready)
 */

export interface Transaction {
  id: string;
  userId: string;
  receiverId: string;
  amount: number;
  timestamp: string;
  location: string;
}

export interface FraudSignal {
  type: string;
  severity: "critical" | "high" | "medium" | "low";
  score: number;
  detail: string;
  metadata?: Record<string, unknown>;
}

// ── 1. Z-SCORE ─────────────────────────────────────────────────────────────────
export function calculateZScore(
  amount: number,
  historicalAmounts: number[]
): { zScore: number; mean: number; stdDev: number } {
  if (historicalAmounts.length === 0) return { zScore: 0, mean: 0, stdDev: 0 };
  const mean = historicalAmounts.reduce((a, b) => a + b, 0) / historicalAmounts.length;
  const variance =
    historicalAmounts.reduce((a, b) => a + Math.pow(b - mean, 2), 0) /
    historicalAmounts.length;
  const stdDev = Math.sqrt(variance) || 1;
  const zScore = Math.abs((amount - mean) / stdDev);
  return { zScore: parseFloat(zScore.toFixed(2)), mean, stdDev };
}

export function zScoreAlert(
  tx: Transaction,
  historicalAmounts: number[],
  threshold = 2.5
): FraudSignal | null {
  const { zScore, mean } = calculateZScore(tx.amount, historicalAmounts);
  if (zScore < threshold) return null;
  const severity =
    zScore >= 8 ? "critical" : zScore >= 5 ? "high" : zScore >= 3 ? "medium" : "low";
  return {
    type: "Z_SCORE_OUTLIER",
    severity,
    score: parseFloat(Math.min(zScore, 10).toFixed(1)),
    detail: `Z-Score ${zScore} melebihi threshold ${threshold}. Rata-rata historis: Rp ${mean.toLocaleString("id-ID")}`,
    metadata: { zScore, mean, threshold },
  };
}

// ── 2. IQR ─────────────────────────────────────────────────────────────────────
export function calculateIQR(amounts: number[]): {
  q1: number; q3: number; iqr: number; upper: number; lower: number;
} {
  const sorted = [...amounts].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  return { q1, q3, iqr, upper: q3 + 1.5 * iqr, lower: q1 - 1.5 * iqr };
}

export function iqrAlert(
  tx: Transaction,
  historicalAmounts: number[]
): FraudSignal | null {
  const { upper, q3, iqr } = calculateIQR(historicalAmounts);
  if (tx.amount <= upper) return null;
  const multiplier = parseFloat(((tx.amount - q3) / iqr).toFixed(2));
  const severity = multiplier > 3 ? "critical" : multiplier > 2 ? "high" : "medium";
  return {
    type: "IQR_OUTLIER",
    severity,
    score: Math.min(multiplier * 2, 10),
    detail: `Nilai ${multiplier}× di atas Q3+IQR (batas: Rp ${upper.toLocaleString("id-ID")})`,
    metadata: { upper, multiplier, q3, iqr },
  };
}

// ── 3. CIRCULAR TRANSFER DETECTION ────────────────────────────────────────────
interface TxEdge { from: string; to: string; amount: number; timestamp: string }

export function detectCircularFlow(
  transactions: TxEdge[],
  windowMinutes = 60
): FraudSignal[] {
  const signals: FraudSignal[] = [];

  // Build adjacency — pairs within time window
  const recentTxs = transactions.filter((tx) => {
    const txTime = new Date(tx.timestamp).getTime();
    const cutoff = Date.now() - windowMinutes * 60 * 1000;
    return txTime >= cutoff;
  });

  const edgeMap = new Map<string, TxEdge[]>();
  for (const tx of recentTxs) {
    const key = `${tx.from}->${tx.to}`;
    edgeMap.set(key, [...(edgeMap.get(key) ?? []), tx]);
  }

  // Check A->B->A pattern (simple 2-cycle)
  for (const [key, txs] of edgeMap) {
    const [from, to] = key.split("->");
    const reverse = `${to}->${from}`;
    if (edgeMap.has(reverse)) {
      const revTxs = edgeMap.get(reverse)!;
      const totalAmount = [...txs, ...revTxs].reduce((a, t) => a + t.amount, 0);
      signals.push({
        type: "CIRCULAR_TRANSFER_2",
        severity: "critical",
        score: 9.5,
        detail: `Circular transfer: ${from} → ${to} → ${from} dalam ${windowMinutes} menit. Total: Rp ${totalAmount.toLocaleString("id-ID")}`,
        metadata: { from, to, totalAmount, txCount: txs.length + revTxs.length },
      });
    }
  }

  // DFS for longer cycles (3-node)
  const nodes = [...new Set(recentTxs.flatMap((t) => [t.from, t.to]))];
  const adj = new Map<string, string[]>();
  for (const node of nodes) adj.set(node, []);
  for (const tx of recentTxs) adj.get(tx.from)?.push(tx.to);

  for (const start of nodes) {
    const visited = new Set<string>();
    const dfs = (node: string, path: string[]) => {
      if (path.length > 1 && node === start) {
        if (path.length >= 3) {
          signals.push({
            type: "CIRCULAR_TRANSFER_MULTI",
            severity: "critical",
            score: 9.8,
            detail: `Multi-node circular flow: ${path.join(" → ")} → ${start}`,
            metadata: { path: [...path, start], length: path.length },
          });
        }
        return;
      }
      if (visited.has(node) || path.length > 5) return;
      visited.add(node);
      for (const next of adj.get(node) ?? []) dfs(next, [...path, node]);
    };
    dfs(start, []);
  }

  return signals;
}

// ── 4. VELOCITY FRAUD ─────────────────────────────────────────────────────────
export function detectVelocityFraud(
  userId: string,
  userTxs: Transaction[],
  windowMinutes = 10,
  maxCount = 5
): FraudSignal | null {
  const now = Date.now();
  const cutoff = now - windowMinutes * 60 * 1000;
  const recent = userTxs.filter(
    (tx) => tx.userId === userId && new Date(tx.timestamp).getTime() >= cutoff
  );
  if (recent.length <= maxCount) return null;
  const totalAmount = recent.reduce((a, t) => a + t.amount, 0);
  return {
    type: "VELOCITY_FRAUD",
    severity: recent.length > 10 ? "critical" : "high",
    score: Math.min((recent.length / maxCount) * 4, 10),
    detail: `${recent.length} transaksi dalam ${windowMinutes} menit (batas: ${maxCount}). Total: Rp ${totalAmount.toLocaleString("id-ID")}`,
    metadata: { count: recent.length, windowMinutes, totalAmount },
  };
}

// ── 5. LOCATION JUMP ──────────────────────────────────────────────────────────
const CITY_COORDS: Record<string, [number, number]> = {
  "Jakarta Selatan": [-6.2615, 106.8106],
  "Jakarta Utara": [-6.1381, 106.8756],
  "Jakarta Barat": [-6.1683, 106.7637],
  "Jakarta Timur": [-6.2251, 106.9004],
  "Bandung": [-6.9175, 107.6191],
  "Surabaya": [-7.2575, 112.7521],
  "Medan": [3.5952, 98.6722],
  "Makassar": [-5.1477, 119.4327],
  "Bali": [-8.3405, 115.0920],
  "Yogyakarta": [-7.7956, 110.3695],
  "Semarang": [-6.9667, 110.4167],
  "Palembang": [-2.9761, 104.7754],
};

function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a[0] * Math.PI) / 180) *
      Math.cos((b[0] * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function detectLocationJump(
  txA: Transaction,
  txB: Transaction,
  maxMinutes = 30
): FraudSignal | null {
  const coordA = CITY_COORDS[txA.location];
  const coordB = CITY_COORDS[txB.location];
  if (!coordA || !coordB || txA.location === txB.location) return null;

  const timeDiffMin =
    Math.abs(
      new Date(txB.timestamp).getTime() - new Date(txA.timestamp).getTime()
    ) / 60000;
  const distKm = haversineKm(coordA, coordB);

  if (timeDiffMin > maxMinutes || distKm < 50) return null;
  const speedKmh = distKm / (timeDiffMin / 60);

  return {
    type: "LOCATION_JUMP",
    severity: speedKmh > 500 ? "critical" : "high",
    score: speedKmh > 800 ? 9 : speedKmh > 500 ? 7.5 : 5.5,
    detail: `Lompat lokasi: ${txA.location} → ${txB.location} (${distKm.toFixed(0)}km) dalam ${timeDiffMin.toFixed(0)} menit. Kecepatan tidak mungkin: ${speedKmh.toFixed(0)} km/h`,
    metadata: { from: txA.location, to: txB.location, distKm, timeDiffMin, speedKmh },
  };
}

// ── 6. DORMANT ACCOUNT REACTIVATION ────────────────────────────────────────────
export function detectDormantAccount(
  lastActivityDate: string,
  currentTx: Transaction,
  dormantDays = 90,
  highAmountThreshold = 100_000_000
): FraudSignal | null {
  const last = new Date(lastActivityDate).getTime();
  const now = Date.now();
  const inactiveDays = Math.floor((now - last) / (1000 * 60 * 60 * 24));

  if (inactiveDays < dormantDays) return null;

  const severity =
    inactiveDays > 180 && currentTx.amount > highAmountThreshold
      ? "critical"
      : inactiveDays > 90
      ? "high"
      : "medium";

  return {
    type: "DORMANT_REACTIVATION",
    severity,
    score: Math.min(6 + inactiveDays / 60, 10),
    detail: `Akun tidak aktif ${inactiveDays} hari lalu tiba-tiba transfer Rp ${currentTx.amount.toLocaleString("id-ID")}`,
    metadata: { inactiveDays, amount: currentTx.amount, lastActivity: lastActivityDate },
  };
}

// ── 7. HYBRID RISK SCORE ──────────────────────────────────────────────────────
export function computeHybridRiskScore(signals: FraudSignal[]): {
  score: number;
  level: "critical" | "high" | "medium" | "low";
  dominant: string;
} {
  if (signals.length === 0) return { score: 0, level: "low", dominant: "none" };
  const weights: Record<string, number> = {
    CIRCULAR_TRANSFER_2: 1.0,
    CIRCULAR_TRANSFER_MULTI: 1.0,
    VELOCITY_FRAUD: 0.9,
    DORMANT_REACTIVATION: 0.85,
    LOCATION_JUMP: 0.8,
    Z_SCORE_OUTLIER: 0.75,
    IQR_OUTLIER: 0.6,
  };

  let weightedSum = 0, totalWeight = 0;
  for (const sig of signals) {
    const w = weights[sig.type] ?? 0.5;
    weightedSum += sig.score * w;
    totalWeight += w;
  }
  const score = parseFloat(
    Math.min(totalWeight > 0 ? weightedSum / totalWeight : 0, 10).toFixed(1)
  );
  const level =
    score >= 8 ? "critical" : score >= 6 ? "high" : score >= 4 ? "medium" : "low";
  const dominant = signals.reduce((a, b) => (a.score > b.score ? a : b)).type;

  return { score, level, dominant };
}
