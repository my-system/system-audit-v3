import type { Transaction, Alert, Case, InvestigationCase, AlertCenterAlert, GlobalFilters } from "@/types";

export function filterTransactions(transactions: Transaction[], filters: GlobalFilters): Transaction[] {
  return transactions.filter((tx) => {
    // Risk level filter
    if (filters.riskLevel !== "all" && tx.riskLevel !== filters.riskLevel) return false;
    
    // Location filter
    if (filters.location !== "all" && tx.location !== filters.location) return false;
    
    // Detection method filter
    if (filters.detectionMethod !== "all" && tx.method !== filters.detectionMethod) return false;
    
    // Amount range filter
    if (filters.amountMin > 0 && tx.amount < filters.amountMin) return false;
    if (filters.amountMax > 0 && tx.amount > filters.amountMax) return false;
    
    // Date range filter
    const txDate = new Date(tx.timestamp);
    const now = new Date();
    const cutoff = new Date();
    
    switch (filters.dateRange) {
      case "today":
        cutoff.setHours(0, 0, 0, 0);
        break;
      case "7d":
        cutoff.setDate(now.getDate() - 7);
        break;
      case "30d":
        cutoff.setDate(now.getDate() - 30);
        break;
      case "90d":
        cutoff.setDate(now.getDate() - 90);
        break;
      default:
        return true;
    }
    
    return txDate >= cutoff;
  });
}

export function filterAlerts(alerts: AlertCenterAlert[], filters: GlobalFilters): AlertCenterAlert[] {
  return alerts.filter((alert) => {
    // Risk level filter
    if (filters.riskLevel !== "all" && alert.riskLevel !== filters.riskLevel) return false;
    
    // Location filter
    if (filters.location !== "all" && alert.location !== filters.location) return false;
    
    // Date range filter
    const alertDate = new Date(alert.timestamp);
    const now = new Date();
    const cutoff = new Date();
    
    switch (filters.dateRange) {
      case "today":
        cutoff.setHours(0, 0, 0, 0);
        break;
      case "7d":
        cutoff.setDate(now.getDate() - 7);
        break;
      case "30d":
        cutoff.setDate(now.getDate() - 30);
        break;
      case "90d":
        cutoff.setDate(now.getDate() - 90);
        break;
      default:
        return true;
    }
    
    return alertDate >= cutoff;
  });
}

export function calculateKPIs(transactions: Transaction[], alerts: AlertCenterAlert[]) {
  const totalTransactions = transactions.length;
  const totalAlerts = alerts.length;
  const totalAmount = transactions.reduce((sum, tx) => sum + tx.amount, 0);
  const uniqueUsers = new Set(transactions.map((tx) => tx.senderId)).size;
  const avgAmount = totalTransactions > 0 ? totalAmount / totalTransactions : 0;
  const fraudRate = totalTransactions > 0 ? (totalAlerts / totalTransactions) * 100 : 0;
  
  const criticalCount = alerts.filter((a) => a.riskLevel === "critical").length;
  const highCount = alerts.filter((a) => a.riskLevel === "high").length;
  const mediumCount = alerts.filter((a) => a.riskLevel === "medium").length;
  const lowCount = alerts.filter((a) => a.riskLevel === "low").length;
  
  return {
    totalTransactions,
    totalAlerts,
    totalAmount,
    uniqueUsers,
    avgAmount,
    fraudRate,
    systemHealth: 99.8,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
  };
}

export function generateDailyTrendData(transactions: Transaction[]) {
  const data: Record<string, { transactions: number; alerts: number; amount: number }> = {};
  
  transactions.forEach((tx) => {
    const date = tx.timestamp.split("T")[0];
    if (!data[date]) {
      data[date] = { transactions: 0, alerts: 0, amount: 0 };
    }
    data[date].transactions++;
    data[date].amount += tx.amount;
    if (tx.status === "flagged") {
      data[date].alerts++;
    }
  });
  
  return Object.entries(data)
    .map(([date, values]) => ({
      date,
      transactions: values.transactions,
      alerts: values.alerts,
      amount: values.amount,
      fraud: values.alerts,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function generateHourlyTrendData(transactions: Transaction[]) {
  const data: Record<string, { transactions: number; alerts: number }> = {};
  
  transactions.forEach((tx) => {
    const hour = tx.timestamp.split("T")[1].substring(0, 2);
    if (!data[hour]) {
      data[hour] = { transactions: 0, alerts: 0 };
    }
    data[hour].transactions++;
    if (tx.status === "flagged") {
      data[hour].alerts++;
    }
  });
  
  return Object.entries(data)
    .map(([hour, values]) => ({
      hour: `${hour}:00`,
      transactions: values.transactions,
      alerts: values.alerts,
    }))
    .sort((a, b) => a.hour.localeCompare(b.hour));
}

export function generateLocationData(transactions: Transaction[]) {
  const data: Record<string, { transactions: number; alerts: number; amount: number }> = {};
  
  transactions.forEach((tx) => {
    if (!data[tx.location]) {
      data[tx.location] = { transactions: 0, alerts: 0, amount: 0 };
    }
    data[tx.location].transactions++;
    data[tx.location].amount += tx.amount;
    if (tx.status === "flagged") {
      data[tx.location].alerts++;
    }
  });
  
  return Object.entries(data).map(([location, values]) => ({
    location,
    transactions: values.transactions,
    alerts: values.alerts,
    amount: values.amount,
  }));
}

export function generateRiskDistributionData(alerts: AlertCenterAlert[]) {
  const distribution = {
    critical: alerts.filter((a) => a.riskLevel === "critical").length,
    high: alerts.filter((a) => a.riskLevel === "high").length,
    medium: alerts.filter((a) => a.riskLevel === "medium").length,
    low: alerts.filter((a) => a.riskLevel === "low").length,
  };
  
  return [
    { name: "Critical", value: distribution.critical, color: "#ef4444" },
    { name: "High", value: distribution.high, color: "#f59e0b" },
    { name: "Medium", value: distribution.medium, color: "#eab308" },
    { name: "Low", value: distribution.low, color: "#10b981" },
  ];
}

export function generateGraphData(transactions: Transaction[]) {
  const nodes = new Map<string, { id: string; label: string; risk: string; amount: number; connections: number }>();
  const edges: Array<{ source: string; target: string; amount: number; timestamp: string }> = [];
  
  transactions.forEach((tx) => {
    // Add sender node
    if (!nodes.has(tx.senderId)) {
      nodes.set(tx.senderId, {
        id: tx.senderId,
        label: tx.senderName,
        risk: tx.riskLevel,
        amount: 0,
        connections: 0,
      });
    }
    const senderNode = nodes.get(tx.senderId)!;
    senderNode.amount += tx.amount;
    senderNode.connections++;
    
    // Add receiver node
    if (!nodes.has(tx.receiverId)) {
      nodes.set(tx.receiverId, {
        id: tx.receiverId,
        label: tx.receiverName,
        risk: "low",
        amount: 0,
        connections: 0,
      });
    }
    const receiverNode = nodes.get(tx.receiverId)!;
    receiverNode.amount += tx.amount;
    receiverNode.connections++;
    
    // Add edge
    edges.push({
      source: tx.senderId,
      target: tx.receiverId,
      amount: tx.amount,
      timestamp: tx.timestamp,
    });
  });
  
  return {
    nodes: Array.from(nodes.values()),
    edges,
  };
}

export function generateCircularFlows(transactions: Transaction[]) {
  const flows: Array<{ path: string[]; pathLabel: string; amount: number; startTime: string; endTime: string; durationMinutes: number; risk: string }> = [];
  
  // Simple 2-cycle detection
  const edgeMap = new Map<string, Array<{ amount: number; timestamp: string }>>();
  
  transactions.forEach((tx) => {
    const key = `${tx.senderId}->${tx.receiverId}`;
    if (!edgeMap.has(key)) {
      edgeMap.set(key, []);
    }
    edgeMap.get(key)!.push({ amount: tx.amount, timestamp: tx.timestamp });
  });
  
  for (const [key, txs] of edgeMap) {
    const [from, to] = key.split("->");
    const reverse = `${to}->${from}`;
    
    if (edgeMap.has(reverse)) {
      const revTxs = edgeMap.get(reverse)!;
      const totalAmount = [...txs, ...revTxs].reduce((sum, t) => sum + t.amount, 0);
      const allTimestamps = [...txs, ...revTxs].map((t) => new Date(t.timestamp).getTime());
      const startTime = new Date(Math.min(...allTimestamps)).toISOString();
      const endTime = new Date(Math.max(...allTimestamps)).toISOString();
      const durationMinutes = (new Date(endTime).getTime() - new Date(startTime).getTime()) / (1000 * 60);
      
      flows.push({
        path: [from, to, from],
        pathLabel: `${from} → ${to} → ${from}`,
        amount: totalAmount,
        startTime,
        endTime,
        durationMinutes,
        risk: totalAmount > 100_000_000 ? "critical" : "high",
      });
    }
  }
  
  return flows;
}

export function generateActivityFeed(transactions: Transaction[], alerts: AlertCenterAlert[], cases: InvestigationCase[]) {
  const feed: Array<{ id: string; time: string; message: string; type: string; severity?: string }> = [];
  
  // Add alert activities
  alerts.slice(0, 10).forEach((alert) => {
    feed.push({
      id: alert.id,
      time: alert.timestamp,
      message: `New ${alert.riskLevel} alert: ${alert.reason}`,
      type: "alert",
      severity: alert.riskLevel,
    });
  });
  
  // Add case activities
  cases.slice(0, 5).forEach((c) => {
    feed.push({
      id: c.id,
      time: c.createdAt,
      message: `Case ${c.id} created for ${c.userName}`,
      type: "case",
      severity: c.riskLevel,
    });
  });
  
  // Sort by time descending
  return feed.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
}

export function generateUserProfile(userId: string, transactions: Transaction[]) {
  const userTxs = transactions.filter((tx) => tx.senderId === userId || tx.receiverId === userId);
  
  if (userTxs.length === 0) return null;
  
  const totalAmount = userTxs.reduce((sum, tx) => sum + tx.amount, 0);
  const avgAmount = totalAmount / userTxs.length;
  const maxAmount = Math.max(...userTxs.map((tx) => tx.amount));
  const lastActivity = userTxs[userTxs.length - 1].timestamp;
  const locations = Array.from(new Set(userTxs.map((tx) => tx.location)));
  
  return {
    userId,
    userName: userTxs[0].senderId === userId ? userTxs[0].senderName : userTxs[0].receiverName,
    email: `${userId.toLowerCase()}@example.com`,
    phone: "081234567890",
    registrationDate: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
    kycStatus: "verified" as const,
    riskScore: userTxs[0].riskScore,
    totalTransactions: userTxs.length,
    totalAmount,
    avgAmount,
    maxAmount,
    lastActivity,
    deviceFingerprint: `FP-${userId}`,
    locations,
  };
}

export function generateTimelineEvents(caseId: string, transactions: Transaction[], alerts: AlertCenterAlert[], notes: any[]) {
  const events: Array<{ id: string; caseId: string; timestamp: string; type: string; title: string; description: string; author?: string }> = [];
  
  // Add transaction events
  transactions.slice(0, 5).forEach((tx) => {
    events.push({
      id: tx.id,
      caseId,
      timestamp: tx.timestamp,
      type: "transaction",
      title: "Transaction",
      description: `Transfer Rp ${tx.amount.toLocaleString("id-ID")} to ${tx.receiverName}`,
    });
  });
  
  // Add alert events
  alerts.filter((a) => a.linkedCaseId === caseId).forEach((alert) => {
    events.push({
      id: alert.id,
      caseId,
      timestamp: alert.timestamp,
      type: "alert",
      title: "Alert Generated",
      description: alert.reason,
    });
  });
  
  // Add note events
  notes.forEach((note) => {
    events.push({
      id: note.id,
      caseId,
      timestamp: note.timestamp,
      type: "note",
      title: "Note Added",
      description: note.content,
      author: note.author,
    });
  });
  
  return events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}
