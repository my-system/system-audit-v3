// prisma/seed.ts
// Run: npx prisma db seed
// Generates: 500 users, 25,000 transactions, fraud scenarios

import { PrismaClient, RiskLevel, TxStatus, AlertStatus, CaseStatus, DetectionMethod, UploadStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// ── Helpers ────────────────────────────────────────────────────────────────────
function seededRandom(seed: number) {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.floor(seededRandom(seed) * arr.length)];
}

function randomAmount(seed: number, profile: "micro" | "small" | "medium" | "large" | "whale"): number {
  const ranges = {
    micro:  [10_000, 500_000],
    small:  [500_000, 10_000_000],
    medium: [10_000_000, 100_000_000],
    large:  [100_000_000, 500_000_000],
    whale:  [500_000_000, 2_000_000_000],
  };
  const [min, max] = ranges[profile];
  return Math.floor(seededRandom(seed) * (max - min) + min);
}

function calcZScore(amount: number, mean: number, std: number): number {
  return std === 0 ? 0 : Math.abs((amount - mean) / std);
}

function zScoreToRisk(z: number): { riskLevel: RiskLevel; riskScore: number } {
  if (z >= 8)  return { riskLevel: "CRITICAL", riskScore: Math.min(z, 10) };
  if (z >= 5)  return { riskLevel: "CRITICAL", riskScore: z };
  if (z >= 3)  return { riskLevel: "HIGH",     riskScore: z };
  if (z >= 2)  return { riskLevel: "MEDIUM",   riskScore: z };
  return        { riskLevel: "LOW",      riskScore: z };
}

// ── Constants ─────────────────────────────────────────────────────────────────
const LOCATIONS = [
  "Jakarta Selatan", "Jakarta Utara", "Jakarta Barat", "Jakarta Timur", "Jakarta Pusat",
  "Surabaya", "Bandung", "Medan", "Makassar", "Semarang",
  "Yogyakarta", "Palembang", "Pekanbaru", "Bali", "Malang",
];

const FIRST_NAMES = [
  "Andi","Budi","Citra","Dewi","Eko","Fajar","Gita","Hendra","Indah","Joko",
  "Kartika","Lina","Maman","Nani","Otto","Putri","Rahmat","Sari","Tono","Umi",
  "Vino","Wahyu","Xena","Yani","Zahra","Ahmad","Bagas","Candra","Dian","Edy",
  "Fitri","Gunawan","Hesti","Irwan","Juliana","Kevin","Laila","Maya","Nanda","Ogi",
  "Priya","Qori","Rizal","Surya","Tika","Umar","Vera","Wulan","Yuda","Zulfi",
];
const LAST_NAMES = [
  "Prasetyo","Santoso","Dewi","Rahayu","Wijaya","Nugroho","Permata","Kurnia",
  "Wulandari","Susilo","Sari","Marlina","Suparman","Suryani","Firmansyah",
  "Anggraeni","Hidayat","Indah","Hartono","Kalsum","Rangkuti","Setiawan",
  "Puspita","Kusuma","Amelia","Fauzi","Prakosa","Lestari","Purnomo","Gunawan",
];

const SYSTEM_USERS = [
  { email: "admin@sentinel.id",   name: "Admin Sentinel",  role: "ADMIN"   as const, password: "admin123"   },
  { email: "rudi@sentinel.id",    name: "Rudi Hartanto",   role: "AUDITOR" as const, password: "auditor123" },
  { email: "maya@sentinel.id",    name: "Maya Dewi",       role: "ANALYST" as const, password: "analyst123" },
  { email: "bima@sentinel.id",    name: "Bima Santosa",    role: "AUDITOR" as const, password: "auditor123" },
  { email: "viewer@sentinel.id",  name: "Viewer Demo",     role: "VIEWER"  as const, password: "viewer123"  },
];

async function main() {
  console.log("🌱 Seeding Sentinel database...");

  // ── 1. System Users ──────────────────────────────────────────────────────────
  console.log("  → Creating system users...");
  const systemUsers = await Promise.all(
    SYSTEM_USERS.map(u => prisma.systemUser.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        name: u.name,
        role: u.role,
        passwordHash: bcrypt.hashSync(u.password, 10),
        isActive: true,
      },
    }))
  );
  const adminUser = systemUsers[0];
  const auditorUser = systemUsers[1];

  // ── 2. Dummy Upload ───────────────────────────────────────────────────────────
  const dummyUpload = await prisma.upload.upsert({
    where: { id: "seed-upload-001" },
    update: {},
    create: {
      id: "seed-upload-001",
      fileName: "transaksi_seed_25000.csv",
      fileSize: 4_500_000,
      rowCount: 25_000,
      insertedCount: 24_891,
      updatedCount: 0,
      rejectedCount: 109,
      status: "COMPLETED",
      uploadedById: adminUser.id,
      analysisRan: true,
    },
  });

  // ── 3. Bank Users (500) ───────────────────────────────────────────────────────
  console.log("  → Creating 500 bank users...");
  const bankUserIds: string[] = [];
  const BATCH = 50;

  for (let batch = 0; batch < 10; batch++) {
    const users = [];
    for (let i = 0; i < BATCH; i++) {
      const idx = batch * BATCH + i;
      const seed = idx * 31 + 7;
      const firstName = pick(FIRST_NAMES, seed);
      const lastName = pick(LAST_NAMES, seed + 3);
      const extId = `U${String(idx + 1).padStart(4, "0")}`;
      users.push({
        externalId: extId,
        name: `${firstName} ${lastName}`,
        location: pick(LOCATIONS, seed + 5),
        riskScore: 0,
        riskLevel: "LOW" as RiskLevel,
        totalTxCount: 0,
        totalTxAmount: 0,
        isActive: seededRandom(seed + 9) > 0.03,
        lastActivityAt: new Date(Date.now() - Math.floor(seededRandom(seed + 11) * 90 * 24 * 60 * 60 * 1000)),
      });
    }
    const created = await Promise.all(
      users.map(u => prisma.bankUser.upsert({
        where: { externalId: u.externalId },
        update: {},
        create: u,
      }))
    );
    bankUserIds.push(...created.map(u => u.id));
  }
  console.log(`  ✓ ${bankUserIds.length} bank users created`);

  // Get all bank users with their IDs mapped
  const allBankUsers = await prisma.bankUser.findMany({ select: { id: true, externalId: true } });
  const userMap = new Map(allBankUsers.map(u => [u.externalId, u.id]));

  // ── 4. Transactions (25,000) ─────────────────────────────────────────────────
  console.log("  → Generating 25,000 transactions...");

  // Calculate per-user mean/std for z-score
  const userAmountProfiles = new Map<string, { mean: number; std: number }>();
  for (let i = 0; i < bankUserIds.length; i++) {
    const seed = i * 17;
    const profileType = seededRandom(seed) < 0.6 ? "micro"
      : seededRandom(seed+1) < 0.7 ? "small"
        : seededRandom(seed+2) < 0.7 ? "medium"
          : seededRandom(seed+3) < 0.8 ? "large" : "whale";
    const mean = randomAmount(seed + 100, profileType as "micro");
    const std = mean * (0.3 + seededRandom(seed + 50) * 0.5);
    userAmountProfiles.set(bankUserIds[i], { mean, std });
  }

  // Fraud scenario user IDs (first 20 users)
  const fraudUsers = bankUserIds.slice(0, 20);

  let txInserted = 0;
  const TX_BATCH = 500;
  const totalTx = 25_000;

  for (let b = 0; b < totalTx / TX_BATCH; b++) {
    const txBatch = [];
    for (let i = 0; i < TX_BATCH; i++) {
      const idx = b * TX_BATCH + i;
      const seed = idx * 97 + 13;
      const senderIdx = Math.floor(seededRandom(seed) * bankUserIds.length);
      const receiverIdx = Math.floor(seededRandom(seed + 1) * bankUserIds.length);
      if (senderIdx === receiverIdx) continue;

      const senderId = bankUserIds[senderIdx];
      const receiverId = bankUserIds[receiverIdx];
      const profile = userAmountProfiles.get(senderId)!;

      // Determine if this is a fraud scenario
      const isFraudScenario = fraudUsers.includes(senderId) && seededRandom(seed + 88) < 0.15;
      
      let amount: number;
      if (isFraudScenario) {
        // Spike amount 5-15x normal
        amount = Math.floor(profile.mean * (5 + seededRandom(seed + 77) * 10));
      } else {
        amount = Math.max(10_000, Math.floor(profile.mean + (seededRandom(seed + 3) - 0.5) * 2 * profile.std));
      }

      const daysAgo = Math.floor(seededRandom(seed + 5) * 90);
      const hoursAgo = Math.floor(seededRandom(seed + 6) * 24);
      const timestamp = new Date(Date.now() - daysAgo * 86400000 - hoursAgo * 3600000);

      // Midnight activity (higher risk)
      const isMidnight = timestamp.getHours() >= 0 && timestamp.getHours() <= 4;
      if (isMidnight && isFraudScenario) amount = Math.floor(amount * 1.5);

      const zScore = calcZScore(amount, profile.mean, profile.std);
      const adjustedZ = isFraudScenario ? zScore * 1.5 : zScore;
      const { riskLevel, riskScore } = zScoreToRisk(adjustedZ);

      const extId = `TX${String(idx + 1).padStart(6, "0")}`;
      txBatch.push({
        externalId: extId,
        senderId,
        receiverId,
        amount,
        timestamp,
        location: pick(LOCATIONS, seed + 7),
        riskScore: parseFloat(Math.min(riskScore, 10).toFixed(2)),
        riskLevel,
        status: riskLevel === "CRITICAL" || riskLevel === "HIGH" ? "FLAGGED" as TxStatus : "CLEAR" as TxStatus,
        zScore: parseFloat(adjustedZ.toFixed(2)),
        detectionMethod: "Z_SCORE" as DetectionMethod,
        isCircular: false,
        uploadId: dummyUpload.id,
      });
    }

    await prisma.transaction.createMany({ data: txBatch, skipDuplicates: true });
    txInserted += txBatch.length;

    if ((b + 1) % 10 === 0) {
      process.stdout.write(`\r    ${txInserted.toLocaleString()} transactions...`);
    }
  }
  console.log(`\n  ✓ ${txInserted.toLocaleString()} transactions created`);

  // ── 5. Circular Transfer Scenarios ──────────────────────────────────────────
  console.log("  → Adding circular transfer scenarios...");
  const circularGroups = [
    [bankUserIds[0], bankUserIds[1]],           // A→B→A (2-node)
    [bankUserIds[2], bankUserIds[3], bankUserIds[4]], // A→B→C→A (3-node)
    [bankUserIds[5], bankUserIds[6]],
    [bankUserIds[7], bankUserIds[8], bankUserIds[9]],
  ];

  for (const [gi, group] of circularGroups.entries()) {
    const baseTime = new Date();
    baseTime.setDate(baseTime.getDate() - gi);
    baseTime.setHours(2, gi * 10, 0, 0);

    for (let i = 0; i < group.length; i++) {
      const senderId = group[i];
      const receiverId = group[(i + 1) % group.length];
      const amount = 400_000_000 + gi * 50_000_000;
      const ts = new Date(baseTime.getTime() + i * 20 * 60000);
      const extId = `CIRC${gi}_${i}_${Date.now()}`;

      await prisma.transaction.upsert({
        where: { externalId: extId },
        update: {},
        create: {
          externalId: extId, senderId, receiverId, amount, timestamp: ts,
          location: pick(LOCATIONS, gi * 7 + i),
          riskScore: 9.5, riskLevel: "CRITICAL", status: "FLAGGED",
          zScore: 9.2, detectionMethod: "CIRCULAR_TRANSFER", isCircular: true,
          uploadId: dummyUpload.id,
        },
      });
    }
  }
  console.log("  ✓ Circular transfer scenarios added");

  // ── 6. Alerts from CRITICAL/HIGH transactions ────────────────────────────────
  console.log("  → Creating alerts...");
  const flaggedTxs = await prisma.transaction.findMany({
    where: { riskLevel: { in: ["CRITICAL", "HIGH"] } },
    take: 500,
    include: { sender: true },
  });

  const ALERT_REASONS: Record<string, string[]> = {
    CRITICAL: [
      "Z-Score {z} melebihi threshold kritis 5.0 — Nominal anomali ekstrem",
      "Circular transfer terdeteksi — dana berputar antar akun dalam {min} menit",
      "Transfer tengah malam {amount} — aktivitas tidak normal jam {hour}:00",
      "Amount melebihi 500jt threshold — memerlukan verifikasi manual segera",
    ],
    HIGH: [
      "Z-Score {z} — Nilai 3–5× standar deviasi di atas rata-rata historis",
      "Velocity fraud: beberapa transfer dalam waktu singkat ke receiver berbeda",
      "IQR outlier {mul}× batas atas — pola tidak sesuai historis akun",
      "Isolation Forest anomaly score tinggi — pola tidak umum terdeteksi",
    ],
  };

  let alertCount = 0;
  for (const tx of flaggedTxs) {
    const reasons = ALERT_REASONS[tx.riskLevel] ?? ALERT_REASONS.HIGH;
    const reason = pick(reasons, alertCount + 7)
      .replace("{z}", tx.zScore?.toFixed(1) ?? "N/A")
      .replace("{amount}", `Rp ${Number(tx.amount).toLocaleString("id-ID")}`)
      .replace("{hour}", String(new Date(tx.timestamp).getHours()))
      .replace("{min}", "30")
      .replace("{mul}", (2 + Math.random()).toFixed(1));

    await prisma.alert.upsert({
      where: { transactionId: tx.id },
      update: {},
      create: {
        transactionId: tx.id,
        bankUserId: tx.senderId,
        reason,
        riskLevel: tx.riskLevel,
        score: tx.riskScore,
        status: alertCount % 5 === 0 ? "REVIEWED" : alertCount % 12 === 0 ? "RESOLVED" : "NEW",
        detectionType: tx.detectionMethod ?? "Z_SCORE",
        metadata: { zScore: tx.zScore, amount: Number(tx.amount), location: tx.location },
      },
    });
    alertCount++;
  }
  console.log(`  ✓ ${alertCount} alerts created`);

  // ── 7. Cases ─────────────────────────────────────────────────────────────────
  console.log("  → Creating investigation cases...");
  const topRiskUsers = await prisma.bankUser.findMany({
    where: { riskLevel: { in: ["CRITICAL", "HIGH"] } },
    take: 10,
  });

  const caseStatuses: CaseStatus[] = ["OPEN","INVESTIGATING","ESCALATED","CLOSED"];
  const caseData = [
    { idx: 0, score: 9.8, level: "CRITICAL" as RiskLevel, status: "INVESTIGATING" as CaseStatus, assignIdx: 1 },
    { idx: 1, score: 9.5, level: "CRITICAL" as RiskLevel, status: "OPEN"          as CaseStatus, assignIdx: -1 },
    { idx: 2, score: 9.1, level: "CRITICAL" as RiskLevel, status: "ESCALATED"     as CaseStatus, assignIdx: 3 },
    { idx: 3, score: 8.3, level: "CRITICAL" as RiskLevel, status: "INVESTIGATING" as CaseStatus, assignIdx: 1 },
    { idx: 4, score: 7.9, level: "HIGH"     as RiskLevel, status: "OPEN"          as CaseStatus, assignIdx: -1 },
    { idx: 5, score: 7.4, level: "HIGH"     as RiskLevel, status: "CLOSED"        as CaseStatus, assignIdx: 2 },
  ];

  const createdCases = [];
  for (const [ci, cd] of caseData.entries()) {
    if (!topRiskUsers[cd.idx]) continue;
    const user = topRiskUsers[cd.idx];
    const caseNum = `CASE-${String(ci + 1).padStart(3, "0")}`;

    const c = await prisma.case.upsert({
      where: { caseNumber: caseNum },
      update: {},
      create: {
        caseNumber: caseNum,
        bankUserId: user.id,
        title: `Investigasi ${user.name ?? user.externalId} — Anomali Transaksi`,
        description: `Terdeteksi pola transaksi mencurigakan dengan risk score ${cd.score}. Memerlukan investigasi mendalam.`,
        riskScore: cd.score,
        riskLevel: cd.level,
        status: cd.status,
        assignedToId: cd.assignIdx >= 0 ? systemUsers[cd.assignIdx]?.id : null,
        priority: Math.ceil(cd.score),
        totalTxCount: 5 + ci * 2,
        totalAmount: Math.floor(cd.score * 100_000_000),
        closedAt: cd.status === "CLOSED" ? new Date() : null,
      },
    });
    createdCases.push(c);
  }

  // Case notes
  for (const c of createdCases.slice(0, 3)) {
    await prisma.caseNote.createMany({
      skipDuplicates: true,
      data: [
        { caseId: c.id, authorId: auditorUser.id, content: "Case dibuka berdasarkan alert otomatis. Perlu review transaksi terkait." },
        { caseId: c.id, authorId: systemUsers[2].id, content: "Analisis awal: pola mencurigakan pada 3 transaksi besar dalam 2 jam." },
      ],
    });
  }
  console.log(`  ✓ ${createdCases.length} cases + notes created`);

  // ── 8. Graph Edges (from circular tx) ────────────────────────────────────────
  console.log("  → Building graph edges...");
  const circularTxs = await prisma.transaction.findMany({
    where: { isCircular: true },
    take: 100,
  });
  for (const tx of circularTxs) {
    await prisma.graphEdge.upsert({
      where: { id: `ge-${tx.id}` },
      update: {},
      create: {
        id: `ge-${tx.id}`,
        sourceId: tx.senderId,
        targetId: tx.receiverId,
        transactionId: tx.id,
        amount: tx.amount,
        timestamp: tx.timestamp,
        isCircular: true,
        weight: tx.riskScore / 10,
      },
    });
  }
  console.log("  ✓ Graph edges created");

  // ── 9. Default Settings ───────────────────────────────────────────────────────
  console.log("  → Seeding default settings...");
  const defaultSettings = [
    { key: "zscore_threshold",    value: 2.5 },
    { key: "auto_threshold",      value: true },
    { key: "lookback_days",       value: 30 },
    { key: "risk_sensitivity",    value: 75 },
    { key: "velocity_window_min", value: 10 },
    { key: "velocity_max_count",  value: 5 },
    { key: "dormant_days",        value: 90 },
    { key: "critical_amount",     value: 500_000_000 },
    { key: "notify_email",        value: true },
    { key: "notify_telegram",     value: true },
    { key: "notify_slack",        value: false },
    { key: "detection_methods",   value: ["Z_SCORE","IQR","CIRCULAR_TRANSFER","VELOCITY_FRAUD","HYBRID_AI"] },
  ];
  for (const s of defaultSettings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: {},
      create: { key: s.key, value: s.value, updatedBy: adminUser.id },
    });
  }
  console.log("  ✓ Default settings seeded");

  // ── 10. Update user risk scores from transactions ─────────────────────────────
  console.log("  → Updating user risk aggregates...");
  const userStats = await prisma.transaction.groupBy({
    by: ["senderId"],
    _count: { id: true },
    _sum: { amount: true },
    _max: { riskScore: true },
  });

  for (const stat of userStats.slice(0, 200)) {
    const maxRisk = stat._max.riskScore ?? 0;
    const riskLevel: RiskLevel = maxRisk >= 8 ? "CRITICAL" : maxRisk >= 6 ? "HIGH" : maxRisk >= 4 ? "MEDIUM" : "LOW";
    await prisma.bankUser.update({
      where: { id: stat.senderId },
      data: {
        riskScore: parseFloat(maxRisk.toFixed(2)),
        riskLevel,
        totalTxCount: stat._count.id,
        totalTxAmount: stat._sum.amount ?? 0,
      },
    });
  }
  console.log("  ✓ User risk scores updated");

  // ── Summary ───────────────────────────────────────────────────────────────────
  const counts = await Promise.all([
    prisma.systemUser.count(),
    prisma.bankUser.count(),
    prisma.transaction.count(),
    prisma.alert.count(),
    prisma.case.count(),
    prisma.graphEdge.count(),
  ]);

  console.log("\n✅ SEED COMPLETE");
  console.log("┌────────────────────────────────────────┐");
  console.log(`│  System Users:  ${String(counts[0]).padStart(8)} (Admin/Auditor/Analyst) │`);
  console.log(`│  Bank Users:    ${String(counts[1]).padStart(8)}                        │`);
  console.log(`│  Transactions:  ${String(counts[2]).padStart(8)}                        │`);
  console.log(`│  Alerts:        ${String(counts[3]).padStart(8)}                        │`);
  console.log(`│  Cases:         ${String(counts[4]).padStart(8)}                        │`);
  console.log(`│  Graph Edges:   ${String(counts[5]).padStart(8)}                        │`);
  console.log("└────────────────────────────────────────┘");
  console.log("\n🔑 Test Credentials:");
  console.log("  admin@sentinel.id   / admin123");
  console.log("  rudi@sentinel.id    / auditor123  (Auditor)");
  console.log("  maya@sentinel.id    / analyst123  (Analyst)");
  console.log("  viewer@sentinel.id  / viewer123   (Viewer)");
}

main().catch(console.error).finally(() => prisma.$disconnect());
