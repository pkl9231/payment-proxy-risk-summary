import express from "express";
import chargeRoutes from "./routes/charge.routes";
import { transactionService } from "./services/transaction.service";
import { getMemoryUsage } from "./utils/memory";
import { getConnectionStatus } from "./utils/database";

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get("/health", (req, res) => {
  const dbStatus = getConnectionStatus();
  res.json({
    status: dbStatus ? "healthy" : "degraded",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: getMemoryUsage(),
    database: {
      status: dbStatus ? "connected" : "disconnected"
    },
    version: process.env.npm_package_version || "1.0.0"
  });
});

// System stats endpoint
app.get("/stats", async (req, res) => {
  try {
    const stats = await transactionService.getStats();
    res.json({
      system: {
        uptime: process.uptime(),
        memory: getMemoryUsage(),
        nodeVersion: process.version
      },
      transactions: stats
    });
  } catch (error) {
    console.error("Error getting stats:", error);
    res.status(500).json({
      error: "Internal server error",
      message: "Failed to retrieve statistics"
    });
  }
});

// Main routes
app.use("/charge", chargeRoutes);

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({
    error: "Not found",
    message: `Route ${req.method} ${req.originalUrl} not found`
  });
});

// Error handler
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Unhandled error:", error);
  res.status(500).json({
    error: "Internal server error",
    message: "An unexpected error occurred"
  });
});

export default app;