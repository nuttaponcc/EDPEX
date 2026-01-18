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


// =====================================================
// EdPEx Enhancement Queries
// =====================================================

import {
  edpexCategories, InsertEdpexCategory,
  edpexItems, InsertEdpexItem,
  edpexQuestions, InsertEdpexQuestion,
  organizationalProfile, InsertOrganizationalProfile,
  selfAssessments, InsertSelfAssessment,
  evidences, InsertEvidence,
  actionPlans, InsertActionPlan,
  actionPlanUpdates, InsertActionPlanUpdate,
  benchmarkingData, InsertBenchmarkingData,
  edpexScoring, InsertEdpexScoring,
  edpexTotalScores, InsertEdpexTotalScore,
  gapAnalysis, InsertGapAnalysis
} from "../drizzle/schema";

// ============ EDPEX CATEGORIES ============
export async function getAllEdpexCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(edpexCategories).orderBy(asc(edpexCategories.categoryNumber));
}

export async function getEdpexCategoryById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(edpexCategories).where(eq(edpexCategories.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function initDefaultEdpexCategories() {
  const db = await getDb();
  if (!db) return;
  
  const existing = await db.select().from(edpexCategories);
  if (existing.length > 0) return;
  
  const defaultCategories: InsertEdpexCategory[] = [
    { categoryNumber: 1, nameTh: "การนำองค์กร", nameEn: "Leadership", maxScore: 120, categoryType: "process" },
    { categoryNumber: 2, nameTh: "กลยุทธ์", nameEn: "Strategy", maxScore: 85, categoryType: "process" },
    { categoryNumber: 3, nameTh: "ลูกค้า", nameEn: "Customers", maxScore: 85, categoryType: "process" },
    { categoryNumber: 4, nameTh: "การวัด การวิเคราะห์ และการจัดการความรู้", nameEn: "Measurement, Analysis, and Knowledge Management", maxScore: 90, categoryType: "process" },
    { categoryNumber: 5, nameTh: "บุคลากร", nameEn: "Workforce", maxScore: 85, categoryType: "process" },
    { categoryNumber: 6, nameTh: "ระบบปฏิบัติการ", nameEn: "Operations", maxScore: 85, categoryType: "process" },
    { categoryNumber: 7, nameTh: "ผลลัพธ์", nameEn: "Results", maxScore: 450, categoryType: "result" },
  ];
  
  for (const cat of defaultCategories) {
    await db.insert(edpexCategories).values(cat).onDuplicateKeyUpdate({ set: { nameTh: cat.nameTh } });
  }
}

// ============ EDPEX ITEMS ============
export async function getEdpexItemsByCategoryId(categoryId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(edpexItems).where(eq(edpexItems.edpexCategoryId, categoryId)).orderBy(asc(edpexItems.sortOrder));
}

export async function getAllEdpexItems() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(edpexItems).orderBy(asc(edpexItems.edpexCategoryId), asc(edpexItems.sortOrder));
}

export async function createEdpexItem(data: InsertEdpexItem) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(edpexItems).values(data);
  return result[0].insertId;
}

export async function initDefaultEdpexItems() {
  const db = await getDb();
  if (!db) return;
  
  const existing = await db.select().from(edpexItems);
  if (existing.length > 0) return;
  
  const cats = await db.select().from(edpexCategories);
  
  const itemsData: { categoryNumber: number; items: { code: string; nameTh: string; nameEn: string; maxScore: number }[] }[] = [
    {
      categoryNumber: 1,
      items: [
        { code: "1.1", nameTh: "การนำองค์กรโดยผู้นำระดับสูง", nameEn: "Senior Leadership", maxScore: 70 },
        { code: "1.2", nameTh: "การกำกับดูแลและความรับผิดชอบต่อสังคม", nameEn: "Governance and Societal Contributions", maxScore: 50 },
      ]
    },
    {
      categoryNumber: 2,
      items: [
        { code: "2.1", nameTh: "การจัดทำกลยุทธ์", nameEn: "Strategy Development", maxScore: 45 },
        { code: "2.2", nameTh: "การนำกลยุทธ์ไปปฏิบัติ", nameEn: "Strategy Implementation", maxScore: 40 },
      ]
    },
    {
      categoryNumber: 3,
      items: [
        { code: "3.1", nameTh: "เสียงของลูกค้า", nameEn: "Voice of the Customer", maxScore: 40 },
        { code: "3.2", nameTh: "ความผูกพันของลูกค้า", nameEn: "Customer Engagement", maxScore: 45 },
      ]
    },
    {
      categoryNumber: 4,
      items: [
        { code: "4.1", nameTh: "การวัด การวิเคราะห์ และการปรับปรุงผลการดำเนินการขององค์กร", nameEn: "Measurement, Analysis, and Improvement of Organizational Performance", maxScore: 45 },
        { code: "4.2", nameTh: "การจัดการความรู้ สารสนเทศ และเทคโนโลยีสารสนเทศ", nameEn: "Knowledge Management, Information, and Information Technology", maxScore: 45 },
      ]
    },
    {
      categoryNumber: 5,
      items: [
        { code: "5.1", nameTh: "สภาพแวดล้อมของบุคลากร", nameEn: "Workforce Environment", maxScore: 40 },
        { code: "5.2", nameTh: "ความผูกพันของบุคลากร", nameEn: "Workforce Engagement", maxScore: 45 },
      ]
    },
    {
      categoryNumber: 6,
      items: [
        { code: "6.1", nameTh: "กระบวนการทำงาน", nameEn: "Work Processes", maxScore: 45 },
        { code: "6.2", nameTh: "ประสิทธิผลของการปฏิบัติการ", nameEn: "Operational Effectiveness", maxScore: 40 },
      ]
    },
    {
      categoryNumber: 7,
      items: [
        { code: "7.1", nameTh: "ผลลัพธ์ด้านการเรียนรู้ของผู้เรียนและกระบวนการ", nameEn: "Student Learning and Process Results", maxScore: 120 },
        { code: "7.2", nameTh: "ผลลัพธ์ด้านการมุ่งเน้นลูกค้า", nameEn: "Customer-Focused Results", maxScore: 80 },
        { code: "7.3", nameTh: "ผลลัพธ์ด้านการมุ่งเน้นบุคลากร", nameEn: "Workforce-Focused Results", maxScore: 80 },
        { code: "7.4", nameTh: "ผลลัพธ์ด้านการนำองค์กรและการกำกับดูแล", nameEn: "Leadership and Governance Results", maxScore: 80 },
        { code: "7.5", nameTh: "ผลลัพธ์ด้านการเงินและตลาด", nameEn: "Financial and Market Results", maxScore: 90 },
      ]
    },
  ];
  
  for (const catData of itemsData) {
    const cat = cats.find(c => c.categoryNumber === catData.categoryNumber);
    if (!cat) continue;
    
    let sortOrder = 1;
    for (const item of catData.items) {
      await db.insert(edpexItems).values({
        edpexCategoryId: cat.id,
        itemCode: item.code,
        nameTh: item.nameTh,
        nameEn: item.nameEn,
        maxScore: item.maxScore,
        sortOrder: sortOrder++,
      });
    }
  }
}

// ============ ORGANIZATIONAL PROFILE ============
export async function getOrganizationalProfile(fiscalYear: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(organizationalProfile).where(eq(organizationalProfile.fiscalYear, fiscalYear)).orderBy(asc(organizationalProfile.subsection));
}

export async function upsertOrganizationalProfile(data: InsertOrganizationalProfile) {
  const db = await getDb();
  if (!db) return null;
  
  const existing = await db.select().from(organizationalProfile)
    .where(and(
      eq(organizationalProfile.fiscalYear, data.fiscalYear),
      eq(organizationalProfile.subsection, data.subsection)
    )).limit(1);
  
  if (existing.length > 0) {
    await db.update(organizationalProfile).set({
      title: data.title,
      content: data.content,
      updatedBy: data.updatedBy,
    }).where(eq(organizationalProfile.id, existing[0].id));
    return existing[0].id;
  } else {
    const result = await db.insert(organizationalProfile).values(data);
    return result[0].insertId;
  }
}

export async function initDefaultOrganizationalProfile(fiscalYear: number) {
  const db = await getDb();
  if (!db) return;
  
  const existing = await db.select().from(organizationalProfile).where(eq(organizationalProfile.fiscalYear, fiscalYear));
  if (existing.length > 0) return;
  
  const defaultSections = [
    { section: "P1" as const, subsection: "P1ก(1)", title: "ผลิตภัณฑ์หลักที่ส่งมอบ" },
    { section: "P1" as const, subsection: "P1ก(2)", title: "วิสัยทัศน์ พันธกิจ และค่านิยม" },
    { section: "P1" as const, subsection: "P1ก(3)", title: "ลักษณะโดยรวมของบุคลากร" },
    { section: "P1" as const, subsection: "P1ก(4)", title: "สินทรัพย์" },
    { section: "P1" as const, subsection: "P1ก(5)", title: "กฎระเบียบข้อบังคับ" },
    { section: "P1" as const, subsection: "P1ข(1)", title: "โครงสร้างองค์กร" },
    { section: "P1" as const, subsection: "P1ข(2)", title: "ลูกค้าและผู้มีส่วนได้ส่วนเสีย" },
    { section: "P1" as const, subsection: "P1ข(3)", title: "ผู้ส่งมอบและพันธมิตร" },
    { section: "P2" as const, subsection: "P2ก(1)", title: "สภาพแวดล้อมด้านการแข่งขัน" },
    { section: "P2" as const, subsection: "P2ก(2)", title: "บริบทเชิงกลยุทธ์" },
    { section: "P2" as const, subsection: "P2ก(3)", title: "ระบบการปรับปรุงผลการดำเนินการ" },
    { section: "P2" as const, subsection: "P2ข(1)", title: "ความท้าทายเชิงกลยุทธ์" },
    { section: "P2" as const, subsection: "P2ข(2)", title: "ความได้เปรียบเชิงกลยุทธ์" },
  ];
  
  for (const sec of defaultSections) {
    await db.insert(organizationalProfile).values({
      fiscalYear,
      section: sec.section,
      subsection: sec.subsection,
      title: sec.title,
      content: "",
    });
  }
}

// ============ SELF ASSESSMENT ============
export async function getSelfAssessmentsByYear(fiscalYear: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(selfAssessments).where(eq(selfAssessments.fiscalYear, fiscalYear));
}

export async function getSelfAssessmentByItemAndYear(edpexItemId: number, fiscalYear: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(selfAssessments)
    .where(and(eq(selfAssessments.edpexItemId, edpexItemId), eq(selfAssessments.fiscalYear, fiscalYear)))
    .limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function upsertSelfAssessment(data: InsertSelfAssessment) {
  const db = await getDb();
  if (!db) return null;
  
  const existing = await db.select().from(selfAssessments)
    .where(and(
      eq(selfAssessments.fiscalYear, data.fiscalYear),
      eq(selfAssessments.edpexItemId, data.edpexItemId)
    )).limit(1);
  
  // Calculate overall score based on ADLI or LeTCI
  let overallScore = "0";
  if (data.approachScore !== undefined && data.approachScore !== null) {
    // Process category - use ADLI
    const scores = [data.approachScore, data.deploymentScore, data.learningScore, data.integrationScore].filter(s => s !== null && s !== undefined);
    if (scores.length > 0) {
      overallScore = (scores.reduce((a, b) => a + (b || 0), 0) / scores.length).toFixed(2);
    }
  } else if (data.levelScore !== undefined && data.levelScore !== null) {
    // Result category - use LeTCI
    const scores = [data.levelScore, data.trendScore, data.comparisonScore, data.integrationResultScore].filter(s => s !== null && s !== undefined);
    if (scores.length > 0) {
      overallScore = (scores.reduce((a, b) => a + (b || 0), 0) / scores.length).toFixed(2);
    }
  }
  
  if (existing.length > 0) {
    await db.update(selfAssessments).set({
      ...data,
      overallScore,
    }).where(eq(selfAssessments.id, existing[0].id));
    return existing[0].id;
  } else {
    const result = await db.insert(selfAssessments).values({ ...data, overallScore });
    return result[0].insertId;
  }
}

// ============ EVIDENCE ============
export async function getEvidencesByYear(fiscalYear: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(evidences).where(eq(evidences.fiscalYear, fiscalYear)).orderBy(desc(evidences.createdAt));
}

export async function getEvidencesByCategory(edpexCategoryId: number, fiscalYear?: number) {
  const db = await getDb();
  if (!db) return [];
  
  if (fiscalYear) {
    return db.select().from(evidences)
      .where(and(eq(evidences.edpexCategoryId, edpexCategoryId), eq(evidences.fiscalYear, fiscalYear)))
      .orderBy(desc(evidences.createdAt));
  }
  return db.select().from(evidences).where(eq(evidences.edpexCategoryId, edpexCategoryId)).orderBy(desc(evidences.createdAt));
}

export async function createEvidence(data: InsertEvidence) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(evidences).values(data);
  return result[0].insertId;
}

export async function updateEvidence(id: number, data: Partial<InsertEvidence>) {
  const db = await getDb();
  if (!db) return;
  await db.update(evidences).set(data).where(eq(evidences.id, id));
}

export async function deleteEvidence(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(evidences).where(eq(evidences.id, id));
}

// ============ ACTION PLANS ============
export async function getActionPlansByYear(fiscalYear: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(actionPlans).where(eq(actionPlans.fiscalYear, fiscalYear)).orderBy(desc(actionPlans.createdAt));
}

export async function getActionPlanById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(actionPlans).where(eq(actionPlans.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createActionPlan(data: InsertActionPlan) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(actionPlans).values(data);
  return result[0].insertId;
}

export async function updateActionPlan(id: number, data: Partial<InsertActionPlan>) {
  const db = await getDb();
  if (!db) return;
  await db.update(actionPlans).set(data).where(eq(actionPlans.id, id));
}

export async function deleteActionPlan(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(actionPlans).where(eq(actionPlans.id, id));
}

export async function createActionPlanUpdate(data: InsertActionPlanUpdate) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(actionPlanUpdates).values(data);
  return result[0].insertId;
}

export async function getActionPlanUpdates(actionPlanId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(actionPlanUpdates).where(eq(actionPlanUpdates.actionPlanId, actionPlanId)).orderBy(desc(actionPlanUpdates.updateDate));
}

// ============ BENCHMARKING ============
export async function getBenchmarkingByYear(fiscalYear: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(benchmarkingData).where(eq(benchmarkingData.fiscalYear, fiscalYear)).orderBy(desc(benchmarkingData.createdAt));
}

export async function getBenchmarkingByIndicator(indicatorId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(benchmarkingData).where(eq(benchmarkingData.indicatorId, indicatorId)).orderBy(desc(benchmarkingData.createdAt));
}

export async function createBenchmarking(data: InsertBenchmarkingData) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(benchmarkingData).values(data);
  return result[0].insertId;
}

export async function updateBenchmarking(id: number, data: Partial<InsertBenchmarkingData>) {
  const db = await getDb();
  if (!db) return;
  await db.update(benchmarkingData).set(data).where(eq(benchmarkingData.id, id));
}

export async function deleteBenchmarking(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(benchmarkingData).where(eq(benchmarkingData.id, id));
}

// ============ EDPEX SCORING ============
export async function getEdpexScoringByYear(fiscalYear: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(edpexScoring).where(eq(edpexScoring.fiscalYear, fiscalYear)).orderBy(asc(edpexScoring.edpexCategoryId));
}

export async function upsertEdpexScoring(data: InsertEdpexScoring) {
  const db = await getDb();
  if (!db) return null;
  
  const existing = await db.select().from(edpexScoring)
    .where(and(
      eq(edpexScoring.fiscalYear, data.fiscalYear),
      eq(edpexScoring.edpexCategoryId, data.edpexCategoryId)
    )).limit(1);
  
  if (existing.length > 0) {
    await db.update(edpexScoring).set(data).where(eq(edpexScoring.id, existing[0].id));
    return existing[0].id;
  } else {
    const result = await db.insert(edpexScoring).values(data);
    return result[0].insertId;
  }
}

export async function getEdpexTotalScore(fiscalYear: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(edpexTotalScores).where(eq(edpexTotalScores.fiscalYear, fiscalYear)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function upsertEdpexTotalScore(data: InsertEdpexTotalScore) {
  const db = await getDb();
  if (!db) return null;
  
  const existing = await db.select().from(edpexTotalScores).where(eq(edpexTotalScores.fiscalYear, data.fiscalYear)).limit(1);
  
  if (existing.length > 0) {
    await db.update(edpexTotalScores).set(data).where(eq(edpexTotalScores.id, existing[0].id));
    return existing[0].id;
  } else {
    const result = await db.insert(edpexTotalScores).values(data);
    return result[0].insertId;
  }
}

// Calculate EdPEx scores from self-assessments
export async function calculateEdpexScores(fiscalYear: number) {
  const db = await getDb();
  if (!db) return null;
  
  const cats = await db.select().from(edpexCategories);
  const items = await db.select().from(edpexItems);
  const assessments = await db.select().from(selfAssessments).where(eq(selfAssessments.fiscalYear, fiscalYear));
  
  let processTotal = 0;
  let resultTotal = 0;
  
  for (const cat of cats) {
    const catItems = items.filter(i => i.edpexCategoryId === cat.id);
    let catScore = 0;
    let itemCount = 0;
    
    for (const item of catItems) {
      const assessment = assessments.find(a => a.edpexItemId === item.id);
      if (assessment && assessment.overallScore) {
        const score = parseFloat(assessment.overallScore) / 100 * item.maxScore;
        catScore += score;
        itemCount++;
      }
    }
    
    const rawScore = itemCount > 0 ? (catScore / cat.maxScore * 100).toFixed(2) : "0";
    const weightedScore = catScore.toFixed(2);
    
    await upsertEdpexScoring({
      fiscalYear,
      edpexCategoryId: cat.id,
      rawScore,
      weightedScore,
      maxPossibleScore: cat.maxScore,
      scoringMethod: "self_assessment",
    });
    
    if (cat.categoryType === "process") {
      processTotal += catScore;
    } else {
      resultTotal += catScore;
    }
  }
  
  const totalScore = (processTotal + resultTotal).toFixed(2);
  let bandLevel = "1";
  const total = parseFloat(totalScore);
  if (total >= 650) bandLevel = "5";
  else if (total >= 500) bandLevel = "4";
  else if (total >= 350) bandLevel = "3";
  else if (total >= 200) bandLevel = "2";
  
  await upsertEdpexTotalScore({
    fiscalYear,
    processScore: processTotal.toFixed(2),
    resultScore: resultTotal.toFixed(2),
    totalScore,
    bandLevel,
    status: "draft",
  });
  
  return { processScore: processTotal, resultScore: resultTotal, totalScore: total, bandLevel };
}

// ============ GAP ANALYSIS ============
export async function getGapAnalysisByYear(fiscalYear: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(gapAnalysis).where(eq(gapAnalysis.fiscalYear, fiscalYear)).orderBy(desc(gapAnalysis.gapScore));
}

export async function createGapAnalysis(data: InsertGapAnalysis) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(gapAnalysis).values(data);
  return result[0].insertId;
}

export async function updateGapAnalysis(id: number, data: Partial<InsertGapAnalysis>) {
  const db = await getDb();
  if (!db) return;
  await db.update(gapAnalysis).set(data).where(eq(gapAnalysis.id, id));
}

export async function deleteGapAnalysis(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(gapAnalysis).where(eq(gapAnalysis.id, id));
}

// Auto-generate gap analysis from self-assessments
export async function generateGapAnalysis(fiscalYear: number, targetScore: number = 70) {
  const db = await getDb();
  if (!db) return [];
  
  const items = await db.select().from(edpexItems);
  const assessments = await db.select().from(selfAssessments).where(eq(selfAssessments.fiscalYear, fiscalYear));
  
  const gaps = [];
  
  for (const item of items) {
    const assessment = assessments.find(a => a.edpexItemId === item.id);
    const currentScore = assessment?.overallScore ? parseFloat(assessment.overallScore) : 0;
    const gapScore = targetScore - currentScore;
    
    if (gapScore > 0) {
      let priority: "low" | "medium" | "high" | "critical" = "low";
      if (gapScore >= 50) priority = "critical";
      else if (gapScore >= 30) priority = "high";
      else if (gapScore >= 15) priority = "medium";
      
      const id = await createGapAnalysis({
        fiscalYear,
        edpexItemId: item.id,
        currentScore: currentScore.toFixed(2),
        targetScore: targetScore.toFixed(2),
        gapScore: gapScore.toFixed(2),
        gapPercentage: ((gapScore / targetScore) * 100).toFixed(2),
        priority,
      });
      
      gaps.push({ id, itemCode: item.itemCode, currentScore, targetScore, gapScore, priority });
    }
  }
  
  return gaps;
}

// ============ EDPEX DASHBOARD STATS ============
export async function getEdpexDashboardStats(fiscalYear: number) {
  const db = await getDb();
  if (!db) return null;
  
  const cats = await db.select().from(edpexCategories);
  const items = await db.select().from(edpexItems);
  const assessments = await db.select().from(selfAssessments).where(eq(selfAssessments.fiscalYear, fiscalYear));
  const totalScore = await getEdpexTotalScore(fiscalYear);
  const gaps = await db.select().from(gapAnalysis).where(eq(gapAnalysis.fiscalYear, fiscalYear));
  const plans = await db.select().from(actionPlans).where(eq(actionPlans.fiscalYear, fiscalYear));
  const evds = await db.select().from(evidences).where(eq(evidences.fiscalYear, fiscalYear));
  
  const categoryStats = cats.map(cat => {
    const catItems = items.filter(i => i.edpexCategoryId === cat.id);
    const catAssessments = assessments.filter(a => catItems.some(i => i.id === a.edpexItemId));
    const avgScore = catAssessments.length > 0 
      ? catAssessments.reduce((sum, a) => sum + (a.overallScore ? parseFloat(a.overallScore) : 0), 0) / catAssessments.length 
      : 0;
    
    return {
      category: cat,
      itemCount: catItems.length,
      assessedCount: catAssessments.length,
      averageScore: avgScore.toFixed(2),
      completionRate: catItems.length > 0 ? Math.round((catAssessments.length / catItems.length) * 100) : 0,
    };
  });
  
  return {
    categories: categoryStats,
    totalScore,
    totalItems: items.length,
    assessedItems: assessments.length,
    completionRate: items.length > 0 ? Math.round((assessments.length / items.length) * 100) : 0,
    gapCount: gaps.length,
    criticalGaps: gaps.filter(g => g.priority === "critical").length,
    actionPlanCount: plans.length,
    completedPlans: plans.filter(p => p.status === "completed").length,
    evidenceCount: evds.length,
  };
}
