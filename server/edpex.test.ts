import { describe, expect, it, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-user",
    email: "admin@example.com",
    name: "Admin User",
    loginMethod: "manus",
    role: "admin",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

function createUserContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "regular-user",
    email: "user@example.com",
    name: "Regular User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("EdPEx Categories", () => {
  it("should list EdPEx categories for authenticated users", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    
    // This should not throw
    const result = await caller.edpexCategories.list();
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("EdPEx Items", () => {
  it("should list EdPEx items for authenticated users", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.edpexItems.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("should list items by category", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.edpexItems.listByCategory({ categoryId: 1 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("Organizational Profile", () => {
  it("should get organizational profile by year", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.organizationalProfile.get({ fiscalYear: 2568 });
    // Result can be null or an object
    expect(result === null || typeof result === 'object').toBe(true);
  });
});

describe("Self Assessment", () => {
  it("should list assessments by year", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.selfAssessment.listByYear({ fiscalYear: 2568 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("Evidence Management", () => {
  it("should list evidence by year", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.evidence.listByYear({ fiscalYear: 2568 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("Action Plans", () => {
  it("should list action plans by year", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.actionPlan.listByYear({ fiscalYear: 2568 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("Benchmarking", () => {
  it("should list benchmarking data by year", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.benchmarking.listByYear({ fiscalYear: 2568 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("Gap Analysis", () => {
  it("should list gap analysis by year", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.gapAnalysis.listByYear({ fiscalYear: 2568 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("EdPEx Scoring", () => {
  it("should list scoring by year", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.edpexScoring.listByYear({ fiscalYear: 2568 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("EdPEx Dashboard", () => {
  it("should get dashboard stats", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.edpexDashboard.stats({ fiscalYear: 2568 });
    expect(typeof result).toBe('object');
    // Check for actual response structure
    expect(result).toHaveProperty('categories');
    expect(result).toHaveProperty('totalItems');
    expect(result).toHaveProperty('assessedItems');
    expect(result).toHaveProperty('evidenceCount');
    expect(result).toHaveProperty('actionPlanCount');
  });
});
