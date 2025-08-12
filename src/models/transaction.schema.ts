import mongoose, { Schema, Document } from 'mongoose';

export interface ITransaction extends Document {
  id: string;
  clientTxId?: string;
  amount: number;
  currency: string;
  source: 'card' | 'bank' | 'wallet' | 'crypto' | 'other';
  email?: string;
  customerId?: string;
  description?: string;
  metadata?: Record<string, any>;
  riskScore: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  riskReasons: string[];
  riskSummary?: string;
  riskRecommendations: string[];
  llmAction: 'proceed' | 'review' | 'block' | 'manual_review';
  llmConfidence: number;
  additionalChecks: string[];
  status: 'pending' | 'processed' | 'blocked' | 'failed' | 'review' | 'cancelled';
  statusReason?: string;
  provider?: string;
  providerTxId?: string;
  providerResponse?: any;
  createdAt: string;
  processedAt?: string;
  updatedAt?: string;
  userAgent?: string;
  ipAddress?: string;
  country?: string;
  timeOfDay?: number;
  retryCount: number;
  lastRetryAt?: string;
  auditLog: Array<{
    timestamp: string;
    action: string;
    details: string;
    userId?: string;
  }>;
}

const AuditEntrySchema = new Schema({
  timestamp: { type: String, required: true },
  action: { type: String, required: true },
  details: { type: String, required: true },
  userId: { type: String }
}, { _id: false });

const TransactionSchema = new Schema<ITransaction>({
  id: { type: String, required: true, unique: true },
  clientTxId: { type: String, index: true },
  amount: { type: Number, required: true },
  currency: { type: String, required: true },
  source: { 
    type: String, 
    required: true, 
    enum: ['card', 'bank', 'wallet', 'crypto', 'other'] 
  },
  email: { type: String, index: true },
  customerId: { type: String, index: true },
  description: { type: String },
  metadata: { type: Schema.Types.Mixed },
  riskScore: { type: Number, required: true, default: 0 },
  riskLevel: { 
    type: String, 
    required: true, 
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'low'
  },
  riskReasons: [{ type: String }],
  riskSummary: { type: String },
  riskRecommendations: [{ type: String }],
  llmAction: { 
    type: String, 
    required: true, 
    enum: ['proceed', 'review', 'block', 'manual_review'],
    default: 'proceed'
  },
  llmConfidence: { type: Number, required: true, default: 0 },
  additionalChecks: [{ type: String }],
  status: { 
    type: String, 
    required: true, 
    enum: ['pending', 'processed', 'blocked', 'failed', 'review', 'cancelled'],
    default: 'pending'
  },
  statusReason: { type: String },
  provider: { type: String },
  providerTxId: { type: String },
  providerResponse: { type: Schema.Types.Mixed },
  createdAt: { type: String, required: true },
  processedAt: { type: String },
  updatedAt: { type: String },
  userAgent: { type: String },
  ipAddress: { type: String },
  country: { type: String },
  timeOfDay: { type: Number },
  retryCount: { type: Number, default: 0 },
  lastRetryAt: { type: String },
  auditLog: [AuditEntrySchema]
}, {
  timestamps: true,
  collection: 'transactions'
});

// Indexes for better query performance
TransactionSchema.index({ createdAt: -1 });
TransactionSchema.index({ status: 1 });
TransactionSchema.index({ riskLevel: 1 });
TransactionSchema.index({ provider: 1 });
TransactionSchema.index({ 'auditLog.timestamp': -1 });

export const TransactionModel = mongoose.model<ITransaction>('Transaction', TransactionSchema);
