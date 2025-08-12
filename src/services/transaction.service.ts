import { TransactionModel, ITransaction } from '../models/transaction.schema';
import { Transaction, CreateTransactionRequest } from '../models/transaction.model';

export class TransactionService {
  async create(transaction: Transaction): Promise<Transaction> {
    try {
      const doc = new TransactionModel(transaction);
      await doc.save();
      return transaction;
    } catch (error) {
      console.error('Error creating transaction:', error);
      throw error;
    }
  }

  async findById(id: string): Promise<Transaction | null> {
    try {
      const doc = await TransactionModel.findOne({ id }).lean();
      return doc ? this.mapToTransaction(doc) : null;
    } catch (error) {
      console.error('Error finding transaction by ID:', error);
      throw error;
    }
  }

  async findByClientTxId(clientTxId: string): Promise<Transaction | null> {
    try {
      const doc = await TransactionModel.findOne({ clientTxId }).lean();
      return doc ? this.mapToTransaction(doc) : null;
    } catch (error) {
      console.error('Error finding transaction by clientTxId:', error);
      throw error;
    }
  }

  async findByCustomerId(customerId: string): Promise<Transaction[]> {
    try {
      const docs = await TransactionModel.find({ customerId })
        .sort({ createdAt: -1 })
        .lean();
      return docs.map(doc => this.mapToTransaction(doc));
    } catch (error) {
      console.error('Error finding transactions by customerId:', error);
      throw error;
    }
  }

  async findByStatus(status: string): Promise<Transaction[]> {
    try {
      const docs = await TransactionModel.find({ status })
        .sort({ createdAt: -1 })
        .lean();
      return docs.map(doc => this.mapToTransaction(doc));
    } catch (error) {
      console.error('Error finding transactions by status:', error);
      throw error;
    }
  }

  async findByDateRange(startDate: string, endDate: string): Promise<Transaction[]> {
    try {
      const docs = await TransactionModel.find({
        createdAt: { $gte: startDate, $lte: endDate }
      })
        .sort({ createdAt: -1 })
        .lean();
      return docs.map(doc => this.mapToTransaction(doc));
    } catch (error) {
      console.error('Error finding transactions by date range:', error);
      throw error;
    }
  }

  async findAll(limit: number = 50, offset: number = 0): Promise<Transaction[]> {
    try {
      const docs = await TransactionModel.find()
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit)
        .lean();
      return docs.map(doc => this.mapToTransaction(doc));
    } catch (error) {
      console.error('Error finding all transactions:', error);
      throw error;
    }
  }

  async update(id: string, updates: Partial<Transaction>): Promise<Transaction | null> {
    try {
      const doc = await TransactionModel.findOneAndUpdate(
        { id },
        { ...updates, updatedAt: new Date().toISOString() },
        { new: true }
      ).lean();
      return doc ? this.mapToTransaction(doc) : null;
    } catch (error) {
      console.error('Error updating transaction:', error);
      throw error;
    }
  }

  async delete(id: string): Promise<Transaction | null> {
    try {
      const doc = await TransactionModel.findOneAndDelete({ id }).lean();
      return doc ? this.mapToTransaction(doc) : null;
    } catch (error) {
      console.error('Error deleting transaction:', error);
      throw error;
    }
  }

  async count(): Promise<number> {
    try {
      return await TransactionModel.countDocuments();
    } catch (error) {
      console.error('Error counting transactions:', error);
      throw error;
    }
  }

  async getStats() {
    try {
      const stats = {
        total: await this.count(),
        byStatus: {} as Record<string, number>,
        byRiskLevel: {} as Record<string, number>,
        byProvider: {} as Record<string, number>,
        totalAmount: 0,
        averageAmount: 0
      };

      // Get status distribution
      const statusAggregation = await TransactionModel.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]);
      statusAggregation.forEach(item => {
        stats.byStatus[item._id] = item.count;
      });

      // Get risk level distribution
      const riskAggregation = await TransactionModel.aggregate([
        { $group: { _id: '$riskLevel', count: { $sum: 1 } } }
      ]);
      riskAggregation.forEach(item => {
        stats.byRiskLevel[item._id] = item.count;
      });

      // Get provider distribution
      const providerAggregation = await TransactionModel.aggregate([
        { $match: { provider: { $exists: true, $ne: null } } },
        { $group: { _id: '$provider', count: { $sum: 1 } } }
      ]);
      providerAggregation.forEach(item => {
        stats.byProvider[item._id] = item.count;
      });

      // Get amount statistics
      const amountAggregation = await TransactionModel.aggregate([
        { $group: { _id: null, totalAmount: { $sum: '$amount' }, avgAmount: { $avg: '$amount' } } }
      ]);
      
      if (amountAggregation.length > 0) {
        stats.totalAmount = amountAggregation[0].totalAmount;
        stats.averageAmount = amountAggregation[0].avgAmount;
      }

      return stats;
    } catch (error) {
      console.error('Error getting transaction stats:', error);
      throw error;
    }
  }

  private mapToTransaction(doc: ITransaction): Transaction {
    return {
      id: doc.id,
      clientTxId: doc.clientTxId,
      amount: doc.amount,
      currency: doc.currency,
      source: doc.source,
      email: doc.email,
      customerId: doc.customerId,
      description: doc.description,
      metadata: doc.metadata,
      riskScore: doc.riskScore,
      riskLevel: doc.riskLevel,
      riskReasons: doc.riskReasons,
      riskSummary: doc.riskSummary,
      riskRecommendations: doc.riskRecommendations,
      llmAction: doc.llmAction,
      llmConfidence: doc.llmConfidence,
      additionalChecks: doc.additionalChecks,
      status: doc.status,
      statusReason: doc.statusReason,
      provider: doc.provider,
      providerTxId: doc.providerTxId,
      providerResponse: doc.providerResponse,
      createdAt: doc.createdAt,
      processedAt: doc.processedAt,
      updatedAt: doc.updatedAt,
      userAgent: doc.userAgent,
      ipAddress: doc.ipAddress,
      country: doc.country,
      timeOfDay: doc.timeOfDay,
      retryCount: doc.retryCount,
      lastRetryAt: doc.lastRetryAt,
      auditLog: doc.auditLog
    };
  }
}

// Export singleton instance
export const transactionService = new TransactionService();
