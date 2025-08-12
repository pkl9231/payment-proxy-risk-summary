export type TxStatus = "pending" | "processed" | "blocked" | "failed" | "review" | "cancelled";
export type RiskLevel = "low" | "medium" | "high" | "critical";
export type PaymentSource = "card" | "bank" | "wallet" | "crypto" | "other";

export interface Transaction {
  // Core transaction data
  id: string;
  clientTxId?: string;
  amount: number;
  currency: string;
  source: PaymentSource;
  
  // Customer information
  email?: string;
  customerId?: string;
  description?: string;
  metadata?: Record<string, any>;
  
  // Risk assessment
  riskScore: number;
  riskLevel: RiskLevel;
  riskReasons: string[];
  riskSummary?: string;
  riskRecommendations: string[];
  llmAction: 'proceed' | 'review' | 'block' | 'manual_review';
  llmConfidence: number;
  additionalChecks: string[];
  
  // Transaction status
  status: TxStatus;
  statusReason?: string;
  
  // Payment provider details
  provider?: string;
  providerTxId?: string;
  providerResponse?: any;
  
  // Timing information
  createdAt: string;
  processedAt?: string;
  updatedAt?: string;
  
  // Request context
  userAgent?: string;
  ipAddress?: string;
  country?: string;
  timeOfDay?: number;
  
  // Retry information
  retryCount: number;
  lastRetryAt?: string;
  
  // Audit trail
  auditLog: AuditEntry[];
}

export interface AuditEntry {
  timestamp: string;
  action: string;
  details: string;
  userId?: string;
}

export interface CreateTransactionRequest {
  amount: number;
  currency: string;
  source: PaymentSource;
  email?: string;
  customerId?: string;
  description?: string;
  metadata?: Record<string, any>;
  clientTxId?: string;
}

export interface TransactionResponse {
  status: TxStatus;
  transaction: Transaction;
  replay?: boolean;
  message?: string;
}