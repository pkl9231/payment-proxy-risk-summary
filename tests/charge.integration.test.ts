import request from "supertest";
import app from "../src/app";

describe("Charge API Integration", () => {
  it("should process a safe transaction", async () => {
    const res = await request(app)
      .post("/charge")
      .send({ amount: 100, currency: "USD", source: "tok_visa", email: "safe@example.com" });

    expect([200, 500]).toContain(res.status);
    expect(res.body.transaction).toBeDefined();
    expect(res.body.transaction.riskScore).toBeLessThan(0.5);
  });

  it("should block a risky transaction", async () => {
    const res = await request(app)
      .post("/charge")
      .send({ amount: 20000, currency: "USD", source: "tok_visa", email: "fraud@test.com" });

    expect(res.status).toBe(403);
    expect(res.body.transaction.riskScore).toBeGreaterThanOrEqual(0.5);
    expect(res.body.transaction.status).toBe("blocked");
  });

  it("should return same result for idempotent requests", async () => {
    const payload = { amount: 50, currency: "USD", source: "tok_visa" };
    const key = "test-key-123";

    const first = await request(app)
      .post("/charge")
      .set("Idempotency-Key", key)
      .send(payload);

    const second = await request(app)
      .post("/charge")
      .set("Idempotency-Key", key)
      .send(payload);

    expect(second.body.replay).toBe(true);
    expect(second.body.transaction.id).toBe(first.body.transaction.id);
  });
});