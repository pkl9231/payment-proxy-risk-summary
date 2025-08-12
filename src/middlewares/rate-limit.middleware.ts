import { Request, Response, NextFunction } from "express";
import { config } from "../config/config";

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

class RateLimiter {
  private limits: Map<string, RateLimitEntry> = new Map();

  private getKey(req: Request): string {
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const email = req.body?.email || 'no-email';
    return `${ip}:${email}`;
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.limits.entries()) {
      if (now > entry.resetTime) {
        this.limits.delete(key);
      }
    }
  }

  checkLimit(req: Request): { allowed: boolean; remaining: number; resetTime: number } {
    this.cleanup();
    
    const key = this.getKey(req);
    const now = Date.now();
    const windowMs = config.RATE_LIMIT_WINDOW_MS;
    
    let entry = this.limits.get(key);
    
    if (!entry || now > entry.resetTime) {
      entry = {
        count: 0,
        resetTime: now + windowMs
      };
    }
    
    const maxAttempts = req.body?.email ? config.MAX_ATTEMPTS_PER_EMAIL : config.MAX_ATTEMPTS_PER_IP;

    console.log("maxAttempts",maxAttempts);

    console.log("current count",entry.count);
    
    if (entry.count >= maxAttempts) {
      return {
        allowed: false,
        remaining: 0,
        resetTime: entry.resetTime
      };
    }
    
    entry.count++;
    this.limits.set(key, entry);
    
    return {
      allowed: true,
      remaining: maxAttempts - entry.count,
      resetTime: entry.resetTime
    };
  }
}

const rateLimiter = new RateLimiter();

export function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
  const result = rateLimiter.checkLimit(req);
  
  if (!result.allowed) {
    return res.status(429).json({
      error: "Rate limit exceeded",
      message: "Too many requests. Please try again later.",
      resetTime: new Date(result.resetTime).toISOString()
    });
  }
  
  // Add rate limit headers
  res.set({
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': new Date(result.resetTime).toISOString()
  });
  
  next();
}
