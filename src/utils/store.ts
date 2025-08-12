import { Transaction } from "../models/transaction.model";

const transactions: Transaction[] = [];

export const store = {
  add: (tx: Transaction) => { 
    transactions.push(tx); 
    return tx; 
  },
  
  findById: (id: string) => transactions.find(t => t.id === id),
  
  findByClientTxId: (id: string) => transactions.find(t => t.clientTxId === id),
  
  findByCustomerId: (customerId: string) => transactions.filter(t => t.customerId === customerId),
  
  findByStatus: (status: string) => transactions.filter(t => t.status === status),
  
  findByDateRange: (startDate: string, endDate: string) => 
    transactions.filter(t => t.createdAt >= startDate && t.createdAt <= endDate),
  
  update: (id: string, updates: Partial<Transaction>) => {
    const index = transactions.findIndex(t => t.id === id);
    if (index !== -1) {
      transactions[index] = { ...transactions[index], ...updates, updatedAt: new Date().toISOString() };
      return transactions[index];
    }
    return null;
  },
  
  delete: (id: string) => {
    const index = transactions.findIndex(t => t.id === id);
    if (index !== -1) {
      return transactions.splice(index, 1)[0];
    }
    return null;
  },
  
  all: () => [...transactions].reverse(),
  
  count: () => transactions.length,
  
  getStats: () => {
    const stats = {
      total: transactions.length,
      byStatus: {} as Record<string, number>,
      byRiskLevel: {} as Record<string, number>,
      byProvider: {} as Record<string, number>,
      totalAmount: 0,
      averageAmount: 0
    };
    
    transactions.forEach(tx => {
      stats.byStatus[tx.status] = (stats.byStatus[tx.status] || 0) + 1;
      stats.byRiskLevel[tx.riskLevel] = (stats.byRiskLevel[tx.riskLevel] || 0) + 1;
      if (tx.provider) {
        stats.byProvider[tx.provider] = (stats.byProvider[tx.provider] || 0) + 1;
      }
      stats.totalAmount += tx.amount;
    });
    
    stats.averageAmount = stats.total > 0 ? stats.totalAmount / stats.total : 0;
    
    return stats;
  },
  
  clear: () => {
    transactions.length = 0;
  }
};