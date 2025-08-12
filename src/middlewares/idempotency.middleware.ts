import { Request, Response, NextFunction } from "express";
import { transactionService } from "../services/transaction.service";

export async function idempotencyMiddleware(req: Request, res: Response, next: NextFunction) {
  const key = req.header("Idempotency-Key") || req.body?.clientTxId;
  if (!key) return next();

  try {
    const existing = await transactionService.findByClientTxId(key);
    if (existing) {
      return res.status(200).json({ replay: true, transaction: existing });
    }
    req.body.clientTxId = key;
    next();
  } catch (error) {
    console.error("Error checking idempotency:", error);
    next();
  }
}