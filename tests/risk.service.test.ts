import { scoreRisk } from "../src/services/risk.service";
import { config } from "../src/config/config";

describe("Risk Service", () => {
  it("should add risk for amount above threshold (converted to base)", () => {
    const result = scoreRisk({ amount: config.AMOUNT_THRESHOLD + 1, currency: config.RISK_BASE_CURRENCY, source: "card" });
    expect(result.score).toBeGreaterThan(0);
    expect(result.reasons.join(" ")).toMatch(/exceeds threshold/i);
  });

  it("should add risk when 1500 USD exceeds INR threshold via conversion", () => {
    const result = scoreRisk({ amount: 1500, currency: "USD", source: "card", email: "user@example.com" });
    expect(result.reasons.join(" ")).toMatch(/exceeds threshold/i);
  });

  it("should add risk for suspicious email domain", () => {
    // Using test.com which is listed in SUSPICIOUS_DOMAINS
    const result = scoreRisk({ amount: 100, currency: "USD", source: "card", email: "user@test.com" });
    expect(result.score).toBeGreaterThan(0);
    expect(result.reasons.join(" ")).toMatch(/Suspicious email domain/i);
  });

  it("should not exceed 1.0 risk score", () => {
    const result = scoreRisk({ amount: 999999, currency: "USD", source: "card", email: "x@test.com", recentAttemptsFromIp: 5 });
    expect(result.score).toBeLessThanOrEqual(1);
  });
});