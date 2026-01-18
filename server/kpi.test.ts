import { describe, expect, it, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock authenticated user context
function createAuthContext(role: "user" | "admin" = "user"): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "test-user",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "manus",
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

// Mock public context (no user)
function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("KPI System - Public Procedures", () => {
  it("should allow public access to fiscal years list", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    
    // Should not throw error for public access
    const result = await caller.fiscalYears.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("should allow public access to categories list", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.categories.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("should allow public access to indicators list", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.indicators.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("should allow public access to dashboard stats", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.dashboard.stats();
    expect(result).toBeDefined();
    expect(typeof result.totalIndicators).toBe("number");
    expect(typeof result.totalAchieved).toBe("number");
    expect(typeof result.totalNotAchieved).toBe("number");
  });
});

describe("KPI System - Protected Procedures", () => {
  it("should allow authenticated user to init fiscal years", async () => {
    const ctx = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.fiscalYears.init();
    expect(result.success).toBe(true);
  });

  it("should allow authenticated user to init categories", async () => {
    const ctx = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.categories.init();
    expect(result.success).toBe(true);
  });
});

describe("KPI System - Admin Procedures", () => {
  it("should allow admin to list users", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.users.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("should reject non-admin from listing users", async () => {
    const ctx = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);
    
    await expect(caller.users.list()).rejects.toThrow();
  });

  it("should allow admin to create fiscal year", async () => {
    const ctx = createAuthContext("admin");
    const caller = appRouter.createCaller(ctx);
    
    // Use a unique year based on timestamp to avoid duplicate key errors
    const uniqueYear = 3000 + Math.floor(Math.random() * 1000);
    const result = await caller.fiscalYears.create({ year: uniqueYear });
    expect(result.id).toBeDefined();
  });
});

describe("KPI System - Indicator Operations", () => {
  it("should allow authenticated user to create indicator", async () => {
    const ctx = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);
    
    // First get a category
    const categories = await caller.categories.list();
    if (categories.length === 0) {
      await caller.categories.init();
    }
    const updatedCategories = await caller.categories.list();
    
    if (updatedCategories.length > 0) {
      const result = await caller.indicators.create({
        categoryId: updatedCategories[0].id,
        nameTh: "ตัวชี้วัดทดสอบ",
        nameEn: "Test Indicator",
        unit: "ร้อยละ",
      });
      expect(result.id).toBeDefined();
    }
  });

  it("should allow authenticated user to upsert indicator value", async () => {
    const ctx = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);
    
    const indicators = await caller.indicators.list();
    if (indicators.length > 0) {
      const result = await caller.values.upsert({
        indicatorId: indicators[0].id,
        fiscalYear: 2567,
        actualValue: "85.5",
        status: "achieved",
      });
      expect(result.id).toBeDefined();
    }
  });

  it("should allow authenticated user to upsert indicator target", async () => {
    const ctx = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);
    
    const indicators = await caller.indicators.list();
    if (indicators.length > 0) {
      const result = await caller.targets.upsert({
        indicatorId: indicators[0].id,
        fiscalYear: 2567,
        targetValue: "80",
      });
      expect(result.success).toBe(true);
    }
  });
});

describe("KPI System - Dashboard Stats", () => {
  it("should return correct stats structure", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    
    const stats = await caller.dashboard.stats({ fiscalYear: 2567 });
    
    expect(stats).toHaveProperty("totalIndicators");
    expect(stats).toHaveProperty("totalAchieved");
    expect(stats).toHaveProperty("totalNotAchieved");
    expect(stats).toHaveProperty("overallRate");
    expect(stats).toHaveProperty("categories");
    expect(Array.isArray(stats.categories)).toBe(true);
  });

  it("should return trend data", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    
    const trend = await caller.dashboard.trend();
    expect(Array.isArray(trend)).toBe(true);
  });
});

describe("KPI System - Subcategories", () => {
  it("should list subcategories by category", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);
    
    const categories = await caller.categories.list();
    if (categories.length > 0) {
      const subcategories = await caller.subcategories.listByCategory({
        categoryId: categories[0].id,
      });
      expect(Array.isArray(subcategories)).toBe(true);
    }
  });
});

describe("KPI System - Import Logs", () => {
  it("should allow authenticated user to list import logs", async () => {
    const ctx = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);
    
    const logs = await caller.imports.list();
    expect(Array.isArray(logs)).toBe(true);
  });

  it("should allow authenticated user to create import log", async () => {
    const ctx = createAuthContext("user");
    const caller = appRouter.createCaller(ctx);
    
    const result = await caller.imports.create({
      fileName: "test-import.xlsx",
      totalRows: 100,
    });
    expect(result.id).toBeDefined();
  });
});
