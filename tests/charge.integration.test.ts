import request from "supertest";

// Mock LLM service to avoid ESM node-fetch usage in tests
jest.mock("../src/services/llm.service", () => ({
  llmAnalyze: jest.fn().mockResolvedValue({
    summary: "Mocked LLM summary",
    action: "manual_review", // encourage review path
    confidence: 0.8,
    additionalChecks: []
  })
}));

// Mock transaction service to avoid real MongoDB in tests
jest.mock("../src/services/transaction.service", () => {
  const store: any[] = [];
  return {
    transactionService: {
      create: async (tx: any) => { store.push(tx); return tx; },
      findByClientTxId: async (id: string) => store.find(t => t.clientTxId === id) || null,
      findById: async (id: string) => store.find(t => t.id === id) || null,
      findByCustomerId: async (cid: string) => store.filter(t => t.customerId === cid),
      findByStatus: async (status: string) => store.filter(t => t.status === status),
      findByDateRange: async () => store,
      findAll: async () => [...store].reverse(),
      count: async () => store.length,
      getStats: async () => ({
        total: store.length,
        byStatus: store.reduce((acc, t) => { acc[t.status] = (acc[t.status] || 0) + 1; return acc; }, {} as Record<string, number>),
        byRiskLevel: store.reduce((acc, t) => { acc[t.riskLevel] = (acc[t.riskLevel] || 0) + 1; return acc; }, {} as Record<string, number>),
        byProvider: store.reduce((acc, t) => { if (t.provider) acc[t.provider] = (acc[t.provider] || 0) + 1; return acc; }, {} as Record<string, number>),
        totalAmount: store.reduce((sum, t) => sum + (t.amount || 0), 0),
        averageAmount: store.length ? store.reduce((sum, t) => sum + (t.amount || 0), 0) / store.length : 0
      })
    }
  };
});

import app from "../src/app";

describe("Charge API Integration", () => {
  it("should process a safe transaction", async () => {
    const res = await request(app)
      .post("/charge")
      .send({ amount: 100, currency: "USD", source: "card", email: "safe@example.com" });

    expect([200, 500, 202]).toContain(res.status);
    expect(res.body.transaction).toBeDefined();
    expect(res.body.transaction.riskScore).toBeLessThan(0.5);
  });

  it("should block or review a risky transaction", async () => {
    const res = await request(app)
      .post("/charge")
      .send({ amount: 20000, currency: "USD", source: "card", email: "fraud@test.com" });

    expect([403, 202]).toContain(res.status);
    expect(res.body.transaction.riskScore).toBeGreaterThanOrEqual(0.5);
    expect(["blocked", "review"]).toContain(res.body.transaction.status);
  });

  it("should return same result for idempotent requests", async () => {
    const payload = { amount: 50, currency: "USD", source: "card" };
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