import { eq, and, desc, asc, sql, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { 
  InsertUser, users, 
  categories, InsertCategory,
  subcategories, InsertSubcategory,
  indicators, InsertIndicator,
  indicatorTargets, InsertIndicatorTarget,
  indicatorValues, InsertIndicatorValue,
  referenceLinks, InsertReferenceLink,
  fiscalYears, InsertFiscalYear,
  importLogs, InsertImportLog
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============ USER QUERIES ============
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).orderBy(desc(users.createdAt));
}

export async function updateUserRole(userId: number, role: "user" | "admin") {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ role }).where(eq(users.id, userId));
}

// ============ FISCAL YEAR QUERIES ============
export async function getAllFiscalYears() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(fiscalYears).orderBy(desc(fiscalYears.year));
}

export async function createFiscalYear(data: InsertFiscalYear) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(fiscalYears).values(data);
  return result[0].insertId;
}

export async function initDefaultFiscalYears() {
  const db = await getDb();
  if (!db) return;
  
  const existing = await db.select().from(fiscalYears);
  if (existing.length > 0) return;
  
  const years = [2562, 2563, 2564, 2565, 2566, 2567, 2568];
  for (const year of years) {
    await db.insert(fiscalYears).values({ year, isActive: true }).onDuplicateKeyUpdate({ set: { year } });
  }
}

// ============ CATEGORY QUERIES ============
export async function getAllCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).orderBy(asc(categories.sortOrder));
}

export async function createCategory(data: InsertCategory) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(categories).values(data);
  return result[0].insertId;
}

export async function initDefaultCategories() {
  const db = await getDb();
  if (!db) return;
  
  const existing = await db.select().from(categories);
  if (existing.length > 0) return;
  
  const defaultCategories = [
    { code: "graduate", nameTh: "ผลิตบัณฑิต", nameEn: "Graduate Production", sortOrder: 1 },
    { code: "research", nameTh: "วิจัยและบริการวิชาการ-ทำนุ", nameEn: "Research & Academic Services", sortOrder: 2 },
    { code: "admin", nameTh: "บริหารจัดการ", nameEn: "Administration", sortOrder: 3 },
  ];
  
  for (const cat of defaultCategories) {
    await db.insert(categories).values(cat).onDuplicateKeyUpdate({ set: { nameTh: cat.nameTh } });
  }
}

// ============ SUBCATEGORY QUERIES ============
export async function getSubcategoriesByCategoryId(categoryId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(subcategories).where(eq(subcategories.categoryId, categoryId)).orderBy(asc(subcategories.sortOrder));
}

export async function createSubcategory(data: InsertSubcategory) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(subcategories).values(data);
  return result[0].insertId;
}

export async function initDefaultSubcategories() {
  const db = await getDb();
  if (!db) return;
  
  const existing = await db.select().from(subcategories);
  if (existing.length > 0) return;
  
  const cats = await db.select().from(categories);
  const graduateCat = cats.find(c => c.code === "graduate");
  const researchCat = cats.find(c => c.code === "research");
  const adminCat = cats.find(c => c.code === "admin");
  
  if (graduateCat) {
    const subs = [
      { categoryId: graduateCat.id, code: "curriculum", nameTh: "หลักสูตร", sortOrder: 1 },
      { categoryId: graduateCat.id, code: "graduates", nameTh: "บัณฑิต", sortOrder: 2 },
      { categoryId: graduateCat.id, code: "students", nameTh: "นิสิต", sortOrder: 3 },
    ];
    for (const sub of subs) {
      await db.insert(subcategories).values(sub).onDuplicateKeyUpdate({ set: { nameTh: sub.nameTh } });
    }
  }
  
  if (researchCat) {
    const subs = [
      { categoryId: researchCat.id, code: "research_output", nameTh: "ผลงานวิจัย", sortOrder: 1 },
      { categoryId: researchCat.id, code: "research_funding", nameTh: "ทุน", sortOrder: 2 },
      { categoryId: researchCat.id, code: "academic_service", nameTh: "บริการวิชาการ", sortOrder: 3 },
      { categoryId: researchCat.id, code: "international", nameTh: "นานาชาติ", sortOrder: 4 },
      { categoryId: researchCat.id, code: "awards", nameTh: "รางวัล", sortOrder: 5 },
    ];
    for (const sub of subs) {
      await db.insert(subcategories).values(sub).onDuplicateKeyUpdate({ set: { nameTh: sub.nameTh } });
    }
  }
  
  if (adminCat) {
    const subs = [
      { categoryId: adminCat.id, code: "personnel", nameTh: "บุคลากร", sortOrder: 1 },
      { categoryId: adminCat.id, code: "academic_position", nameTh: "ตำแหน่งทางวิชาการ", sortOrder: 2 },
      { categoryId: adminCat.id, code: "satisfaction", nameTh: "ความพึงพอใจ", sortOrder: 3 },
      { categoryId: adminCat.id, code: "innovation", nameTh: "นวัตกรรมการทำงาน", sortOrder: 4 },
      { categoryId: adminCat.id, code: "finance", nameTh: "การเงินและงบประมาณ", sortOrder: 5 },
    ];
    for (const sub of subs) {
      await db.insert(subcategories).values(sub).onDuplicateKeyUpdate({ set: { nameTh: sub.nameTh } });
    }
  }
}

// ============ INDICATOR QUERIES ============
export async function getIndicatorsByCategoryId(categoryId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(indicators).where(eq(indicators.categoryId, categoryId)).orderBy(asc(indicators.sortOrder));
}

export async function getIndicatorById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(indicators).where(eq(indicators.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getAllIndicators() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(indicators).orderBy(asc(indicators.categoryId), asc(indicators.sortOrder));
}

export async function createIndicator(data: InsertIndicator) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(indicators).values(data);
  return result[0].insertId;
}

export async function updateIndicator(id: number, data: Partial<InsertIndicator>) {
  const db = await getDb();
  if (!db) return;
  await db.update(indicators).set(data).where(eq(indicators.id, id));
}

export async function deleteIndicator(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(indicators).where(eq(indicators.id, id));
}

// ============ INDICATOR TARGET QUERIES ============
export async function getTargetsByIndicatorId(indicatorId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(indicatorTargets).where(eq(indicatorTargets.indicatorId, indicatorId)).orderBy(asc(indicatorTargets.fiscalYear));
}

export async function upsertIndicatorTarget(data: InsertIndicatorTarget) {
  const db = await getDb();
  if (!db) return null;
  
  await db.insert(indicatorTargets).values(data).onDuplicateKeyUpdate({
    set: {
      targetValue: data.targetValue,
      targetText: data.targetText,
      targetMin: data.targetMin,
      targetMax: data.targetMax,
    }
  });
}

// ============ INDICATOR VALUE QUERIES ============
export async function getValuesByIndicatorId(indicatorId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(indicatorValues).where(eq(indicatorValues.indicatorId, indicatorId)).orderBy(asc(indicatorValues.fiscalYear));
}

export async function getValuesByFiscalYear(fiscalYear: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(indicatorValues).where(eq(indicatorValues.fiscalYear, fiscalYear));
}

export async function upsertIndicatorValue(data: InsertIndicatorValue) {
  const db = await getDb();
  if (!db) return null;
  
  // Check if exists
  const existing = await db.select().from(indicatorValues)
    .where(and(
      eq(indicatorValues.indicatorId, data.indicatorId),
      eq(indicatorValues.fiscalYear, data.fiscalYear)
    )).limit(1);
  
  if (existing.length > 0) {
    await db.update(indicatorValues).set({
      numerator: data.numerator,
      denominator: data.denominator,
      actualValue: data.actualValue,
      actualText: data.actualText,
      note: data.note,
      status: data.status,
      updatedBy: data.updatedBy,
    }).where(eq(indicatorValues.id, existing[0].id));
    return existing[0].id;
  } else {
    const result = await db.insert(indicatorValues).values(data);
    return result[0].insertId;
  }
}

export async function deleteIndicatorValue(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(indicatorValues).where(eq(indicatorValues.id, id));
}

// ============ REFERENCE LINK QUERIES ============
export async function getLinksByValueId(indicatorValueId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(referenceLinks).where(eq(referenceLinks.indicatorValueId, indicatorValueId));
}

export async function createReferenceLink(data: InsertReferenceLink) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(referenceLinks).values(data);
  return result[0].insertId;
}

export async function deleteReferenceLink(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(referenceLinks).where(eq(referenceLinks.id, id));
}

// ============ IMPORT LOG QUERIES ============
export async function createImportLog(data: InsertImportLog) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(importLogs).values(data);
  return result[0].insertId;
}

export async function updateImportLog(id: number, data: Partial<InsertImportLog>) {
  const db = await getDb();
  if (!db) return;
  await db.update(importLogs).set(data).where(eq(importLogs.id, id));
}

export async function getImportLogs() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(importLogs).orderBy(desc(importLogs.createdAt)).limit(50);
}

// ============ DASHBOARD QUERIES ============
export async function getDashboardStats(fiscalYear?: number) {
  const db = await getDb();
  if (!db) return null;
  
  const cats = await db.select().from(categories);
  const allIndicators = await db.select().from(indicators).where(eq(indicators.isActive, true));
  
  let values;
  if (fiscalYear) {
    values = await db.select().from(indicatorValues).where(eq(indicatorValues.fiscalYear, fiscalYear));
  } else {
    values = await db.select().from(indicatorValues);
  }
  
  const stats = cats.map(cat => {
    const catIndicators = allIndicators.filter(i => i.categoryId === cat.id);
    const catValues = values.filter(v => catIndicators.some(i => i.id === v.indicatorId));
    
    const achieved = catValues.filter(v => v.status === "achieved").length;
    const notAchieved = catValues.filter(v => v.status === "not_achieved").length;
    const pending = catValues.filter(v => v.status === "pending" || v.status === "na").length;
    
    return {
      category: cat,
      totalIndicators: catIndicators.length,
      achieved,
      notAchieved,
      pending,
      achievementRate: catValues.length > 0 ? Math.round((achieved / catValues.length) * 100) : 0,
    };
  });
  
  return {
    categories: stats,
    totalIndicators: allIndicators.length,
    totalAchieved: values.filter(v => v.status === "achieved").length,
    totalNotAchieved: values.filter(v => v.status === "not_achieved").length,
    overallRate: values.length > 0 ? Math.round((values.filter(v => v.status === "achieved").length / values.length) * 100) : 0,
  };
}

export async function getTrendData(categoryId?: number) {
  const db = await getDb();
  if (!db) return [];
  
  const years = await db.select().from(fiscalYears).orderBy(asc(fiscalYears.year));
  const allIndicators = categoryId 
    ? await db.select().from(indicators).where(eq(indicators.categoryId, categoryId))
    : await db.select().from(indicators);
  const indicatorIds = allIndicators.map(i => i.id);
  
  if (indicatorIds.length === 0) return [];
  
  const values = await db.select().from(indicatorValues).where(inArray(indicatorValues.indicatorId, indicatorIds));
  
  return years.map(year => {
    const yearValues = values.filter(v => v.fiscalYear === year.year);
    const achieved = yearValues.filter(v => v.status === "achieved").length;
    const total = yearValues.length;
    
    return {
      year: year.year,
      achieved,
      notAchieved: yearValues.filter(v => v.status === "not_achieved").length,
      pending: yearValues.filter(v => v.status === "pending").length,
      achievementRate: total > 0 ? Math.round((achieved / total) * 100) : 0,
    };
  });
}

// ============ DETAILED INDICATOR DATA ============
export async function getIndicatorsWithValues(categoryId: number, fiscalYear?: number) {
  const db = await getDb();
  if (!db) return [];
  
  const inds = await db.select().from(indicators)
    .where(eq(indicators.categoryId, categoryId))
    .orderBy(asc(indicators.sortOrder));
  
  const result = [];
  for (const ind of inds) {
    const targets = await db.select().from(indicatorTargets).where(eq(indicatorTargets.indicatorId, ind.id));
    let values;
    if (fiscalYear) {
      values = await db.select().from(indicatorValues)
        .where(and(eq(indicatorValues.indicatorId, ind.id), eq(indicatorValues.fiscalYear, fiscalYear)));
    } else {
      values = await db.select().from(indicatorValues).where(eq(indicatorValues.indicatorId, ind.id));
    }
    
    result.push({
      ...ind,
      targets,
      values,
    });
  }
  
  return result;
}
