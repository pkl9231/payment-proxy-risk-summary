import { config } from "../config/config";
import { CreateTransactionRequest } from "../models/transaction.model";

interface ProviderResponse {
  status: "success" | "failed" | "pending";
  provider: string;
  providerTxId: string;
  providerResponse?: any;
  error?: string;
  processingTime: number;
}

interface Provider {
  name: string;
  successRate: number;
  processingTime: number;
  enabled: boolean;
  priority: number;
}

class ProviderService {
  private providers: Map<string, Provider> = new Map();
  private providerStats: Map<string, { success: number; total: number }> = new Map();

  constructor() {
    // Initialize providers from config
    Object.entries(config.PROVIDERS).forEach(([key, provider]) => {
      this.providers.set(provider.name, {
        ...provider,
        priority: this.getProviderPriority(provider.name)
      });
      this.providerStats.set(provider.name, { success: 0, total: 0 });
    });
  }

  private getProviderPriority(name: string): number {
    const priorities: Record<string, number> = {
      'stripe': 1,
      'paypal': 2,
      'square': 3
    };
    return priorities[name] || 999;
  }

  private selectProvider(amount: number, currency: string): string {
    const enabledProviders = Array.from(this.providers.values())
      .filter(p => p.enabled)
      .sort((a, b) => a.priority - b.priority);

    if (enabledProviders.length === 0) {
      throw new Error("No payment providers available");
    }

    // Simple round-robin for now, could be enhanced with load balancing
    const index = Math.floor(Math.random() * enabledProviders.length);
    return enabledProviders[index].name;
  }

  private async simulateProviderCall(provider: string, request: CreateTransactionRequest): Promise<ProviderResponse> {
    const providerConfig = this.providers.get(provider);
    if (!providerConfig) {
      throw new Error(`Provider ${provider} not configured`);
    }

    const startTime = Date.now();
    
    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, providerConfig.processingTime));
    
    const processingTime = Date.now() - startTime;
    
    // Simulate success/failure based on configured rate
    const success = Math.random() < providerConfig.successRate;
    
    // Update stats
    const stats = this.providerStats.get(provider) || { success: 0, total: 0 };
    stats.total++;
    if (success) stats.success++;
    this.providerStats.set(provider, stats);

    if (success) {
      return {
        status: "success",
        provider,
        providerTxId: `${provider}_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        processingTime,
        providerResponse: {
          amount: request.amount,
          currency: request.currency,
          status: "succeeded"
        }
      };
    } else {
      return {
        status: "failed",
        provider,
        providerTxId: `${provider}_err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        processingTime,
        error: "Payment processing failed",
        providerResponse: {
          error: "insufficient_funds",
          message: "Payment method declined"
        }
      };
    }
  }

  async routeToProvider(request: CreateTransactionRequest, retryCount = 0): Promise<ProviderResponse> {
    const provider = this.selectProvider(request.amount, request.currency);
    
    try {
      return await this.simulateProviderCall(provider, request);
    } catch (error) {
      // Retry logic
      if (retryCount < config.MAX_RETRIES) {
        console.log(`Provider ${provider} failed, retrying... (${retryCount + 1}/${config.MAX_RETRIES})`);
        await new Promise(resolve => setTimeout(resolve, config.RETRY_DELAY_MS * (retryCount + 1)));
        return this.routeToProvider(request, retryCount + 1);
      }
      
      throw error;
    }
  }

  getProviderStats() {
    const stats: Record<string, { success: number; total: number; successRate: number }> = {};
    
    this.providerStats.forEach((stat, provider) => {
      stats[provider] = {
        ...stat,
        successRate: stat.total > 0 ? stat.success / stat.total : 0
      };
    });
    
    return stats;
  }

  getAvailableProviders(): string[] {
    return Array.from(this.providers.values())
      .filter(p => p.enabled)
      .map(p => p.name);
  }
}

// Export singleton instance
export const providerService = new ProviderService();
export const routeToProvider = (request: CreateTransactionRequest) => providerService.routeToProvider(request);