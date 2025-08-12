import { scoreRisk } from "../src/services/risk.service";
import { config } from "../src/config/config";

describe("Risk Service", () => {
  it("should add risk for amount above threshold", () => {
    const result = scoreRisk({ amount: config.AMOUNT_THRESHOLD + 1 });
    expect(result.score).toBeGreaterThanOrEqual(0.5);
    expect(result.reasons).toContain(`amount exceeds ${config.AMOUNT_THRESHOLD}`);
  });

  it("should add risk for suspicious email domain", () => {
    const result = scoreRisk({ amount: 100, email: "test@suspicious.test" });
    expect(result.score).toBeGreaterThan(0);
    expect(result.reasons[0]).toMatch(/suspicious email/);
  });

  it("should not exceed 1.0 risk score", () => {
    const result = scoreRisk({ amount: 999999, email: "x@suspicious.test", recentAttemptsFromIp: 5 });
    expect(result.score).toBeLessThanOrEqual(1);
  });
});