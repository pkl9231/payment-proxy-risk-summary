import * as dotenv from "dotenv";
dotenv.config();
export const config = {
  // Risk thresholds
  AMOUNT_THRESHOLD: Number(process.env.AMOUNT_THRESHOLD || 10000),
  BLOCK_THRESHOLD: Number(process.env.BLOCK_THRESHOLD || 0.5),
  CRITICAL_RISK_THRESHOLD: Number(process.env.CRITICAL_RISK_THRESHOLD || 0.8),
  
  // Base currency for risk amount comparison
  RISK_BASE_CURRENCY: (process.env.RISK_BASE_CURRENCY || "INR").toUpperCase(),
  
  // Rate limiting
  MAX_ATTEMPTS_PER_IP: Number(process.env.MAX_ATTEMPTS_PER_IP || 10),
  MAX_ATTEMPTS_PER_EMAIL: Number(process.env.MAX_ATTEMPTS_PER_EMAIL || 5),
  RATE_LIMIT_WINDOW_MS: Number(process.env.RATE_LIMIT_WINDOW_MS || 3600000), // 1 hour
  
  // Suspicious patterns
  SUSPICIOUS_DOMAINS: [".ru", "test.com", "temp.com", "disposable.com"],
  HIGH_RISK_COUNTRIES: ["XX", "YY", "ZZ"], // Add actual high-risk country codes
  
  // LLM Configuration
  LLM_PROVIDER: (process.env.LLM_PROVIDER || "gemini").toLowerCase(), // "openai" | "gemini"
  LLM_MODEL: process.env.LLM_MODEL || "gpt-4o-mini",
  LLM_MAX_TOKENS: Number(process.env.LLM_MAX_TOKENS || 150),
  
  // OpenAI
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  
  // Google Gemini
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GEMINI_MODEL: process.env.GEMINI_MODEL || "gemini-2.0-flash",
  
  // Payment providers
  PROVIDERS: {
    STRIPE: {
      name: "stripe",
      successRate: 0.95,
      processingTime: 150,
      enabled: true
    },
    PAYPAL: {
      name: "paypal", 
      successRate: 0.92,
      processingTime: 200,
      enabled: true
    },
    SQUARE: {
      name: "square",
      successRate: 0.94,
      processingTime: 180,
      enabled: false
    }
  },
  
  // Retry configuration
  MAX_RETRIES: Number(process.env.MAX_RETRIES || 3),
  RETRY_DELAY_MS: Number(process.env.RETRY_DELAY_MS || 1000),
  
  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || "info",
  ENABLE_STRUCTURED_LOGGING: process.env.ENABLE_STRUCTURED_LOGGING === "true",
  
  // Security
  API_KEY_HEADER: process.env.API_KEY_HEADER || "X-API-Key",
  WEBHOOK_SECRET: process.env.WEBHOOK_SECRET || "your-webhook-secret",
  
  // Database
  DATABASE_URL: process.env.DATABASE_URL || "mongodb://localhost:27017/payment-proxy",
  
  // Monitoring
  ENABLE_METRICS: process.env.ENABLE_METRICS === "true",
  METRICS_PORT: Number(process.env.METRICS_PORT || 9090),
};