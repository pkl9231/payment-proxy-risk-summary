import { Request, Response, NextFunction } from "express";
import { z } from "zod";

export const chargeSchema = z.object({
  amount: z.number().positive().max(1000000, "Amount too high"),
  currency: z.string().length(3, "Currency must be 3 characters").toUpperCase(),
  source: z.enum(["card", "bank", "wallet", "crypto", "other"], {
    errorMap: () => ({ message: "Source must be one of: card, bank, wallet, crypto, other" })
  }),
  email: z.string().email("Invalid email format").optional(),
  customerId: z.string().min(1, "Customer ID is required").optional(),
  description: z.string().max(500, "Description too long").optional(),
  metadata: z.record(z.any()).optional(),
  clientTxId: z.string().max(100, "Client transaction ID too long").optional(),
});

export const transactionQuerySchema = z.object({
  status: z.enum(["pending", "processed", "blocked", "failed", "review", "cancelled"]).optional(),
  customerId: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  limit: z.number().min(1).max(100).optional(),
  offset: z.number().min(0).optional(),
});

export function validateBody(schema: z.ZodTypeAny) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ 
        error: "Validation failed", 
        details: parsed.error.errors,
        message: "Request body validation failed"
      });
    }
    req.body = parsed.data;
    next();
  };
}

export function validateQuery(schema: z.ZodTypeAny) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ 
        error: "Validation failed", 
        details: parsed.error.errors,
        message: "Query parameters validation failed"
      });
    }
    req.query = parsed.data;
    next();
  };
}