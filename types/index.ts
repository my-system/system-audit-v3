export type RiskLevel = "critical" | "high" | "medium" | "low";
export type TxStatus = "flagged" | "clear" | "investigating" | "resolved";
export type CaseStatus = "open" | "investigating" | "escalated" | "closed";
export type UserRole = "admin" | "auditor" | "analyst" | "viewer";
export type DetectionMethod = "z-score" | "iqr" | "isolation-forest" | "circular" | "cluster" | "hybrid";
export type DateRange = "today" | "7d" | "30d" | "90d";

export interface Transaction {
  id: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  receiverName: string;
  amount: number;
  timestamp: string;
  location: string;
  riskScore: number;
  riskLevel: RiskLevel;
  status: TxStatus;
  method: DetectionMethod;
  zScore?: number;
}

export interface Alert {
  id: string;
  txId: string;
  userId: string;
  userName: string;
  reason: string;
  riskLevel: RiskLevel;
  score: number;
  timestamp: string;
  status: "new" | "reviewed" | "resolved";
  location: string;
}

export interface Case {
  id: string;
  userId: string;
  userName: string;
  riskScore: number;
  riskLevel: RiskLevel;
  status: CaseStatus;
  assignedTo: string;
  createdAt: string;
  updatedAt: string;
  totalTx: number;
  totalAmount: number;
  location: string;
}

export interface KPICard {
  label: string;
  value: string | number;
  change: number;
  changeType: "increase" | "decrease" | "neutral";
  icon: string;
  color: "cyan" | "green" | "orange" | "red" | "purple";
  suffix?: string;
}

export interface ChartDataPoint {
  date: string;
  transactions: number;
  alerts: number;
  amount: number;
  fraud: number;
}

export interface GraphNode {
  id: string;
  label: string;
  risk: RiskLevel;
  amount: number;
  connections: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  amount: number;
  timestamp: string;
}

export interface ActivityFeedItem {
  id: string;
  time: string;
  message: string;
  type: "alert" | "upload" | "cluster" | "login" | "export" | "case";
  severity?: RiskLevel;
}

export interface GlobalFilters {
  dateRange: "today" | "7d" | "30d" | "90d" | "custom";
  riskLevel: RiskLevel | "all";
  location: string;
  amountMin: number;
  amountMax: number;
  detectionMethod: DetectionMethod | "all";
  search: string;
}

// Investigations Types
export interface InvestigationCase extends Case {
  priority: "critical" | "high" | "medium" | "low";
  linkedAlerts: string[];
  linkedTransactions: string[];
  deviceInfo?: string;
  lastActivity: string;
  notes: CaseNote[];
  evidence: Evidence[];
}

export interface CaseNote {
  id: string;
  caseId: string;
  author: string;
  content: string;
  timestamp: string;
  isPrivate: boolean;
}

export interface Evidence {
  id: string;
  caseId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedBy: string;
  uploadedAt: string;
  url: string;
}

export interface TimelineEvent {
  id: string;
  caseId: string;
  timestamp: string;
  type: "alert" | "transaction" | "note" | "evidence" | "status_change" | "assignment";
  title: string;
  description: string;
  author?: string;
  metadata?: Record<string, unknown>;
}

export interface UserProfile {
  userId: string;
  userName: string;
  email: string;
  phone: string;
  registrationDate: string;
  kycStatus: "verified" | "pending" | "rejected";
  riskScore: number;
  totalTransactions: number;
  totalAmount: number;
  avgAmount: number;
  maxAmount: number;
  lastActivity: string;
  deviceFingerprint: string;
  locations: string[];
}

// Alert Center Types
export interface AlertCenterAlert extends Alert {
  detectionMethod: DetectionMethod;
  details: string;
  assignedTo?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  escalatedTo?: string;
  escalatedAt?: string;
  linkedCaseId?: string;
}

export interface AlertFilter {
  severity: RiskLevel | "all";
  status: "new" | "reviewed" | "resolved" | "all";
  dateRange: "today" | "7d" | "30d" | "90d";
  location: string;
  assignedTo: string;
  search: string;
}

export interface AlertAction {
  type: "resolve" | "assign" | "escalate" | "open_case" | "bulk_resolve";
  alertIds: string[];
  payload?: {
    assignedTo?: string;
    escalatedTo?: string;
    reason?: string;
  };
}

// Phase 3 Additional Types
export interface SystemUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface Upload {
  id: string;
  fileName: string;
  fileSize: number;
  rowCount: number;
  insertedCount: number;
  updatedCount: number;
  rejectedCount: number;
  status: "pending" | "processing" | "completed" | "failed";
  errorLog?: Record<string, unknown>;
  uploadedBy: string;
  analysisRan: boolean;
  createdAt: string;
}

export interface Setting {
  id: string;
  key: string;
  value: unknown;
  updatedBy?: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface Report {
  id: string;
  title: string;
  type: "executive" | "compliance" | "audit" | "custom";
  generatedBy: string;
  generatedAt: string;
  periodStart: string;
  periodEnd: string;
  data: Record<string, unknown>;
}
