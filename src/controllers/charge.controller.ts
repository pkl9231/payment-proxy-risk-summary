import { Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { scoreRisk } from "../services/risk.service";
import { routeToProvider } from "../services/provider.service";
import { llmAnalyze } from "../services/llm.service";
import { transactionService } from "../services/transaction.service";
import { config } from "../config/config";
import { Transaction, CreateTransactionRequest, TransactionResponse, AuditEntry } from "../models/transaction.model";

function addAuditEntry(tx: Transaction, action: string, details: string, userId?: string): void {
  const entry: AuditEntry = {
    timestamp: new Date().toISOString(),
    action,
    details,
    userId
  };
  tx.auditLog.push(entry);
}

function extractRequestContext(req: Request) {
  return {
    userAgent: req.get('User-Agent'),
    ipAddress: req.ip || req.connection.remoteAddress,
    country: req.get('CF-IPCountry') || req.get('X-Forwarded-For')?.split(',')[0],
    timeOfDay: new Date().getHours()
  };
}

export async function processCharge(req: Request, res: Response) {
  const startTime = Date.now();
  
  try {
    const { amount, currency, source, email, description, metadata, clientTxId, customerId } = req.body;
    const context = extractRequestContext(req);

    // Create transaction object
    const tx: Transaction = {
      id: uuidv4(),
      clientTxId,
      amount,
      currency,
      source,
      email,
      customerId,
      description,
      metadata,
      riskScore: 0,
      riskLevel: 'low',
      riskReasons: [],
      riskRecommendations: [],
      llmAction: 'proceed',
      llmConfidence: 0,
      additionalChecks: [],
      status: "pending",
      retryCount: 0,
      auditLog: [],
      createdAt: new Date().toISOString(),
      ...context
    };

    addAuditEntry(tx, 'transaction_created', 'Transaction initialized', req.headers['x-user-id'] as string);

    // Risk assessment
    const riskResult = scoreRisk({
      amount,
      currency,
      email,
      source,
      recentAttemptsFromIp: 0, // TODO: Implement IP tracking
      recentAttemptsFromEmail: 0, // TODO: Implement email tracking
      userAgent: context.userAgent,
      ipAddress: context.ipAddress,
      country: context.country,
      timeOfDay: context.timeOfDay
    });

    tx.riskScore = riskResult.score;
    tx.riskLevel = riskResult.riskLevel;
    tx.riskReasons = riskResult.reasons;
    tx.riskRecommendations = riskResult.recommendations;

    addAuditEntry(tx, 'risk_assessed', `Risk score: ${riskResult.score}, Level: ${riskResult.riskLevel}`);

    // LLM analysis
    const llmResult = await llmAnalyze({
      amount,
      currency,
      score: riskResult.score,
      reasons: riskResult.reasons,
      riskLevel: riskResult.riskLevel,
      recommendations: riskResult.recommendations,
      email,
      source,
      country: context.country,
      timeOfDay: context.timeOfDay
    });

    tx.riskSummary = llmResult.summary;
    tx.llmAction = llmResult.action;
    tx.llmConfidence = llmResult.confidence;
    tx.additionalChecks = llmResult.additionalChecks;

    addAuditEntry(tx, 'llm_analyzed', `LLM action: ${llmResult.action}, Confidence: ${llmResult.confidence}`);

    // Decision logic based on risk and LLM analysis
    if (tx.riskScore >= config.CRITICAL_RISK_THRESHOLD || llmResult.action === 'block') {
      tx.status = "blocked";
      tx.statusReason = "Critical risk threshold exceeded";
      addAuditEntry(tx, 'transaction_blocked', 'Transaction blocked due to critical risk');
      
      await transactionService.create(tx);
      const response: TransactionResponse = {
        status: "blocked",
        transaction: tx,
        message: "Transaction blocked due to high risk"
      };
      return res.status(403).json(response);
    }

    if (tx.riskScore >= config.BLOCK_THRESHOLD || llmResult.action === 'manual_review') {
      tx.status = "review";
      tx.statusReason = "Manual review required";
      addAuditEntry(tx, 'manual_review_required', 'Transaction requires manual review');
      
      await transactionService.create(tx);
      const response: TransactionResponse = {
        status: "review",
        transaction: tx,
        message: "Transaction requires manual review"
      };
      return res.status(202).json(response);
    }

    // Process payment
    const request: CreateTransactionRequest = {
      amount,
      currency,
      source,
      email,
      customerId,
      description,
      metadata,
      clientTxId
    };

    const providerResp = await routeToProvider(request);
    
    tx.provider = providerResp.provider;
    tx.providerTxId = providerResp.providerTxId;
    tx.providerResponse = providerResp.providerResponse;

    if (providerResp.status === "success") {
      tx.status = "processed";
      tx.processedAt = new Date().toISOString();
      addAuditEntry(tx, 'payment_processed', `Payment processed via ${providerResp.provider}`);
    } else {
      tx.status = "failed";
      tx.statusReason = providerResp.error || "Payment processing failed";
      addAuditEntry(tx, 'payment_failed', `Payment failed: ${providerResp.error}`);
    }

    tx.updatedAt = new Date().toISOString();
    await transactionService.create(tx);

    const processingTime = Date.now() - startTime;
    const response: TransactionResponse = {
      status: tx.status,
      transaction: tx,
      message: tx.status === "processed" ? "Payment processed successfully" : "Payment processing failed"
    };

    const statusCode = tx.status === "processed" ? 200 : 500;
    res.status(statusCode).json(response);

  } catch (error) {
    console.error("Error processing charge:", error);
    
    const errorResponse: TransactionResponse = {
      status: "failed",
      transaction: {
        id: uuidv4(),
        amount: req.body.amount || 0,
        currency: req.body.currency || "USD",
        source: req.body.source || "unknown",
        riskScore: 0,
        riskLevel: 'low',
        riskReasons: [],
        riskRecommendations: [],
        llmAction: 'proceed',
        llmConfidence: 0,
        additionalChecks: [],
        status: "failed",
        retryCount: 0,
        auditLog: [],
        createdAt: new Date().toISOString()
      },
      message: "Internal server error"
    };

    res.status(500).json(errorResponse);
  }
}

export async function getTransaction(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const transaction = await transactionService.findById(id);
    
    if (!transaction) {
      return res.status(404).json({
        error: "Transaction not found",
        message: `Transaction with ID ${id} not found`
      });
    }

    res.json({ transaction });
  } catch (error) {
    console.error("Error getting transaction:", error);
    res.status(500).json({
      error: "Internal server error",
      message: "Failed to retrieve transaction"
    });
  }
}

export async function getTransactions(req: Request, res: Response) {
  try {
    const { status, customerId, startDate, endDate, limit = 50, offset = 0 } = req.query;
    
    let transactions: Transaction[] = [];
    
    // Apply filters
    if (status) {
      transactions = await transactionService.findByStatus(status as string);
    } else if (customerId) {
      transactions = await transactionService.findByCustomerId(customerId as string);
    } else if (startDate && endDate) {
      transactions = await transactionService.findByDateRange(startDate as string, endDate as string);
    } else {
      transactions = await transactionService.findAll(Number(limit), Number(offset));
    }
    
    // Apply pagination if not already filtered
    if (!status && !customerId && !startDate && !endDate) {
      const total = await transactionService.count();
      res.json({
        transactions,
        pagination: {
          total,
          limit: Number(limit),
          offset: Number(offset),
          hasMore: Number(offset) + Number(limit) < total
        }
      });
    } else {
      res.json({
        transactions,
        pagination: {
          total: transactions.length,
          limit: Number(limit),
          offset: Number(offset),
          hasMore: false
        }
      });
    }
  } catch (error) {
    console.error("Error getting transactions:", error);
    res.status(500).json({
      error: "Internal server error",
      message: "Failed to retrieve transactions"
    });
  }
}

export async function getProviderStats(req: Request, res: Response) {
  try {
    const { providerService } = await import("../services/provider.service");
    const stats = providerService.getProviderStats();
    const availableProviders = providerService.getAvailableProviders();
    
    res.json({
      providers: availableProviders,
      statistics: stats,
      summary: {
        totalTransactions: Object.values(stats).reduce((sum, stat) => sum + stat.total, 0),
        overallSuccessRate: Object.values(stats).reduce((sum, stat) => sum + stat.success, 0) / 
                          Math.max(1, Object.values(stats).reduce((sum, stat) => sum + stat.total, 0))
      }
    });
  } catch (error) {
    console.error("Error getting provider stats:", error);
    res.status(500).json({
      error: "Internal server error",
      message: "Failed to retrieve provider statistics"
    });
  }
}