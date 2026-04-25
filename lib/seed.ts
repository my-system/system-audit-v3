import type { Transaction, Alert, Case, InvestigationCase, AlertCenterAlert } from "@/types";

const USERS = [
  { id: "U001", name: "Andi Prasetyo", email: "andi@example.com", phone: "081234567890" },
  { id: "U002", name: "Budi Santoso", email: "budi@example.com", phone: "081234567891" },
  { id: "U003", name: "Citra Lestari", email: "citra@example.com", phone: "081234567892" },
  { id: "U004", name: "Dewi Anggraini", email: "dewi@example.com", phone: "081234567893" },
  { id: "U005", name: "Eko Kurniawan", email: "eko@example.com", phone: "081234567894" },
  { id: "U006", name: "Fajar Nugraha", email: "fajar@example.com", phone: "081234567895" },
  { id: "U007", name: "Gita Pertiwi", email: "gita@example.com", phone: "081234567896" },
  { id: "U008", name: "Hendra Wijaya", email: "hendra@example.com", phone: "081234567897" },
  { id: "U009", name: "Indah Sari", email: "indah@example.com", phone: "081234567898" },
  { id: "U010", name: "Joko Susilo", email: "joko@example.com", phone: "081234567899" },
];

const LOCATIONS = ["Jakarta Selatan", "Jakarta Utara", "Jakarta Barat", "Jakarta Timur", "Bandung", "Surabaya", "Medan", "Makassar"];

const METHODS: Array<"z-score" | "iqr" | "isolation-forest" | "circular" | "cluster" | "hybrid"> = [
  "z-score", "iqr", "circular", "hybrid"
];

// Circular pairs for fraud patterns
const CIRCULAR_PAIRS: string[][] = [
  ["U001", "U099"],
  ["U045", "U009", "U034"],
  ["U070", "U043", "U059"],
];

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateAmount(): number {
  // Mostly small amounts, some large for fraud detection
  const rand = Math.random();
  if (rand < 0.7) return randomBetween(100_000, 5_000_000);
  if (rand < 0.9) return randomBetween(5_000_000, 50_000_000);
  return randomBetween(50_000_000, 500_000_000);
}

function generateTimestamp(offsetHours: number = 0): string {
  const now = new Date();
  now.setHours(now.getHours() - offsetHours);
  return now.toISOString();
}

export function generateDeterministicData(count: number = 500) {
  const transactions: Transaction[] = [];
  const alerts: AlertCenterAlert[] = [];
  const cases: InvestigationCase[] = [];

  // Generate transactions
  for (let i = 0; i < count; i++) {
    const sender = USERS[i % USERS.length];
    const receiver = USERS[(i + 1) % USERS.length];
    const amount = generateAmount();
    const timestamp = generateTimestamp(randomBetween(0, 24));
    const location = LOCATIONS[i % LOCATIONS.length];
    
    // Calculate risk score based on amount
    const baseRisk = amount > 100_000_000 ? 8 : amount > 50_000_000 ? 6 : amount > 10_000_000 ? 4 : 2;
    const riskScore = Math.min(baseRisk + Math.random() * 2, 10);
    
    const riskLevel: "critical" | "high" | "medium" | "low" = 
      riskScore >= 8 ? "critical" : riskScore >= 6 ? "high" : riskScore >= 4 ? "medium" : "low";
    
    const isCircular = CIRCULAR_PAIRS.some(pair => 
      pair.includes(sender.id) && pair.includes(receiver.id)
    );
    
    const tx: Transaction = {
      id: `TX${String(i + 1).padStart(6, "0")}`,
      senderId: sender.id,
      senderName: sender.name,
      receiverId: receiver.id,
      receiverName: receiver.name,
      amount,
      timestamp,
      location,
      riskScore: parseFloat(riskScore.toFixed(1)),
      riskLevel,
      status: riskScore >= 6 ? "flagged" : "clear",
      method: METHODS[i % METHODS.length],
      zScore: parseFloat((Math.random() * 10).toFixed(2)),
    };
    
    transactions.push(tx);
    
    // Generate alerts for high-risk transactions
    if (riskScore >= 6) {
      alerts.push({
        id: `ALT${String(alerts.length + 1).padStart(4, "0")}`,
        txId: tx.id,
        userId: sender.id,
        userName: sender.name,
        reason: isCircular 
          ? "Circular transfer pattern detected" 
          : `Unusual transaction amount - Z-Score: ${tx.zScore}`,
        riskLevel,
        score: riskScore,
        timestamp,
        status: "new",
        location,
        detectionMethod: tx.method,
        details: `Transaction of Rp ${amount.toLocaleString("id-ID")} from ${sender.name} to ${receiver.name} flagged due to ${riskLevel} risk level`,
      });
    }
  }

  // Generate cases from critical alerts
  const criticalAlerts = alerts.filter(a => a.riskLevel === "critical");
  for (let i = 0; i < Math.min(criticalAlerts.length, 10); i++) {
    const alert = criticalAlerts[i];
    const caseId = `CASE${String(i + 1).padStart(4, "0")}`;
    
    cases.push({
      id: caseId,
      userId: alert.userId,
      userName: alert.userName,
      riskScore: alert.score,
      riskLevel: alert.riskLevel,
      status: i < 3 ? "investigating" : i < 6 ? "open" : "escalated",
      assignedTo: i < 3 ? "Auditor A" : i < 6 ? "Auditor B" : "Team Lead",
      createdAt: alert.timestamp,
      updatedAt: generateTimestamp(randomBetween(0, 12)),
      totalTx: randomBetween(5, 20),
      totalAmount: randomBetween(100_000_000, 1_000_000_000),
      location: alert.location,
      priority: alert.riskLevel,
      linkedAlerts: [alert.id],
      linkedTransactions: [alert.txId],
      lastActivity: generateTimestamp(randomBetween(0, 6)),
      notes: [],
      evidence: [],
    });
    
    // Link alert to case
    const alertIndex = alerts.findIndex(a => a.id === alert.id);
    if (alertIndex !== -1) {
      alerts[alertIndex].linkedCaseId = caseId;
    }
  }

  return { transactions, alerts, cases };
}
