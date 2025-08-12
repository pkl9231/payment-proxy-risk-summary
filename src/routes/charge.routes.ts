import { Router } from "express";
import { processCharge, getTransaction, getTransactions, getProviderStats } from "../controllers/charge.controller";
import { validateBody, validateQuery, chargeSchema, transactionQuerySchema } from "../middlewares/validate.middleware";
import { idempotencyMiddleware } from "../middlewares/idempotency.middleware";
import { rateLimitMiddleware } from "../middlewares/rate-limit.middleware";

const router = Router();

// Process payment
router.post("/", rateLimitMiddleware, validateBody(chargeSchema), idempotencyMiddleware, processCharge);

// Get transaction by ID
router.get("/:id", getTransaction);

// Get transactions with filters
router.get("/", validateQuery(transactionQuerySchema), getTransactions);

// Get provider statistics
router.get("/stats/providers", getProviderStats);

export default router;