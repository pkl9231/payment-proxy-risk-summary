import { config } from "../config/config";
import { convertToBase } from "../utils/fx";

interface RiskPayload {
  amount: number;
  currency: string;
  email?: string;
  source: string;
  recentAttemptsFromIp?: number;
  recentAttemptsFromEmail?: number;
  userAgent?: string;
  ipAddress?: string;
  country?: string;
  timeOfDay?: number;
}

interface RiskResult {
  score: number;
  reasons: string[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  recommendations: string[];
}

export function scoreRisk(payload: RiskPayload): RiskResult {
  let score = 0;
  const reasons: string[] = [];
  const recommendations: string[] = [];

  // Amount-based risk (converted to base currency for comparison)
  const amountInBase = convertToBase(payload.amount, payload.currency);
  if (amountInBase > config.AMOUNT_THRESHOLD) {
    score += 0.3;
    reasons.push(
      `Amount ${payload.amount} ${payload.currency} (~${Math.round(amountInBase)} ${config.RISK_BASE_CURRENCY}) exceeds threshold ${config.AMOUNT_THRESHOLD} ${config.RISK_BASE_CURRENCY}`
    );
    recommendations.push("Consider manual review for high-value transactions");
  }

  // Email domain risk
  if (payload.email) {
    const domain = payload.email.split("@")[1] || "";
    if (config.SUSPICIOUS_DOMAINS.some(d => domain.endsWith(d))) {
      score += 0.25;
      reasons.push(`Suspicious email domain: ${domain}`);
      recommendations.push("Verify customer identity");
    }
    
    // Check for disposable email providers
    const disposableDomains = ['tempmail.org', '10minutemail.com', 'guerrillamail.com'];
    if (disposableDomains.some(d => domain.includes(d))) {
      score += 0.4;
      reasons.push(`Disposable email detected: ${domain}`);
      recommendations.push("Require verified email address");
    }
  }

  // IP-based risk
  if ((payload.recentAttemptsFromIp || 0) >= 3) {
    score += 0.2;
    reasons.push(`Multiple attempts from same IP: ${payload.recentAttemptsFromIp} attempts`);
    recommendations.push("Implement rate limiting");
  }

  if ((payload.recentAttemptsFromIp || 0) >= 10) {
    score += 0.3;
    reasons.push(`Excessive attempts from same IP: ${payload.recentAttemptsFromIp} attempts`);
    recommendations.push("Block IP temporarily");
  }

  // Email frequency risk
  if ((payload.recentAttemptsFromEmail || 0) >= 5) {
    score += 0.25;
    reasons.push(`Multiple attempts from same email: ${payload.recentAttemptsFromEmail} attempts`);
    recommendations.push("Require additional verification");
  }

  // Time-based risk (suspicious hours)
  if (payload.timeOfDay !== undefined) {
    const hour = payload.timeOfDay;
    if (hour >= 23 || hour <= 5) {
      score += 0.15;
      reasons.push(`Transaction during suspicious hours: ${hour}:00`);
      recommendations.push("Monitor for unusual activity patterns");
    }
  }

  // Geographic risk
  if (payload.country && config.HIGH_RISK_COUNTRIES.includes(payload.country)) {
    score += 0.2;
    reasons.push(`High-risk country: ${payload.country}`);
    recommendations.push("Enhanced due diligence required");
  }

  // User agent risk
  if (payload.userAgent) {
    const suspiciousPatterns = ['bot', 'crawler', 'spider', 'scraper'];
    if (suspiciousPatterns.some(pattern => payload.userAgent!.toLowerCase().includes(pattern))) {
      score += 0.3;
      reasons.push(`Suspicious user agent detected`);
      recommendations.push("Verify human user");
    }
  }

  // Source type risk
  if (payload.source === 'card' && !payload.email) {
    score += 0.1;
    reasons.push("Card payment without email verification");
    recommendations.push("Require email for card payments");
  }

  // Normalize score to 0-1 range
  score = Math.min(score, 1);

  // Determine risk level
  let riskLevel: 'low' | 'medium' | 'high' | 'critical';
  if (score >= 0.8) {
    riskLevel = 'critical';
  } else if (score >= 0.6) {
    riskLevel = 'high';
  } else if (score >= 0.3) {
    riskLevel = 'medium';
  } else {
    riskLevel = 'low';
  }

  return { score, reasons, riskLevel, recommendations };
}