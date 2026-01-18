import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Fiscal years table - ปีงบประมาณ
 */
export const fiscalYears = mysqlTable("fiscal_years", {
  id: int("id").autoincrement().primaryKey(),
  year: int("year").notNull().unique(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type FiscalYear = typeof fiscalYears.$inferSelect;
export type InsertFiscalYear = typeof fiscalYears.$inferInsert;

/**
 * Categories table - หมวดหมู่ตัวชี้วัด (3 ด้านหลัก)
 */
export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  nameTh: varchar("nameTh", { length: 255 }).notNull(),
  nameEn: varchar("nameEn", { length: 255 }),
  description: text("description"),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

/**
 * Subcategories table - หมวดหมู่ย่อย
 */
export const subcategories = mysqlTable("subcategories", {
  id: int("id").autoincrement().primaryKey(),
  categoryId: int("categoryId").notNull(),
  code: varchar("code", { length: 50 }).notNull(),
  nameTh: varchar("nameTh", { length: 255 }).notNull(),
  nameEn: varchar("nameEn", { length: 255 }),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Subcategory = typeof subcategories.$inferSelect;
export type InsertSubcategory = typeof subcategories.$inferInsert;

/**
 * Indicators table - ตัวชี้วัด
 */
export const indicators = mysqlTable("indicators", {
  id: int("id").autoincrement().primaryKey(),
  categoryId: int("categoryId").notNull(),
  subcategoryId: int("subcategoryId"),
  edpexCode: varchar("edpexCode", { length: 50 }),
  nameTh: text("nameTh").notNull(),
  nameEn: text("nameEn"),
  numeratorLabel: varchar("numeratorLabel", { length: 255 }),
  denominatorLabel: varchar("denominatorLabel", { length: 255 }),
  unit: varchar("unit", { length: 100 }),
  targetType: mysqlEnum("targetType", ["min", "max", "exact", "range"]).default("min"),
  responsibleUnit: varchar("responsibleUnit", { length: 100 }),
  isActive: boolean("isActive").default(true).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: int("createdBy"),
});

export type Indicator = typeof indicators.$inferSelect;
export type InsertIndicator = typeof indicators.$inferInsert;

/**
 * Indicator targets table - เป้าหมายตัวชี้วัดรายปี
 */
export const indicatorTargets = mysqlTable("indicator_targets", {
  id: int("id").autoincrement().primaryKey(),
  indicatorId: int("indicatorId").notNull(),
  fiscalYear: int("fiscalYear").notNull(),
  targetValue: decimal("targetValue", { precision: 15, scale: 4 }),
  targetText: varchar("targetText", { length: 255 }),
  targetMin: decimal("targetMin", { precision: 15, scale: 4 }),
  targetMax: decimal("targetMax", { precision: 15, scale: 4 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type IndicatorTarget = typeof indicatorTargets.$inferSelect;
export type InsertIndicatorTarget = typeof indicatorTargets.$inferInsert;

/**
 * Indicator values table - ค่าผลการดำเนินงานรายปี
 */
export const indicatorValues = mysqlTable("indicator_values", {
  id: int("id").autoincrement().primaryKey(),
  indicatorId: int("indicatorId").notNull(),
  fiscalYear: int("fiscalYear").notNull(),
  numerator: decimal("numerator", { precision: 15, scale: 4 }),
  denominator: decimal("denominator", { precision: 15, scale: 4 }),
  actualValue: decimal("actualValue", { precision: 15, scale: 4 }),
  actualText: text("actualText"),
  note: text("note"),
  status: mysqlEnum("status", ["achieved", "not_achieved", "pending", "na"]).default("pending"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: int("createdBy"),
  updatedBy: int("updatedBy"),
});

export type IndicatorValue = typeof indicatorValues.$inferSelect;
export type InsertIndicatorValue = typeof indicatorValues.$inferInsert;

/**
 * Reference links table - ลิงก์เอกสารอ้างอิง
 */
export const referenceLinks = mysqlTable("reference_links", {
  id: int("id").autoincrement().primaryKey(),
  indicatorValueId: int("indicatorValueId").notNull(),
  url: text("url").notNull(),
  title: varchar("title", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ReferenceLink = typeof referenceLinks.$inferSelect;
export type InsertReferenceLink = typeof referenceLinks.$inferInsert;

/**
 * Import logs table - บันทึกการ Import ข้อมูล
 */
export const importLogs = mysqlTable("import_logs", {
  id: int("id").autoincrement().primaryKey(),
  fileName: varchar("fileName", { length: 255 }).notNull(),
  fileUrl: text("fileUrl"),
  totalRows: int("totalRows").default(0),
  successRows: int("successRows").default(0),
  errorRows: int("errorRows").default(0),
  status: mysqlEnum("status", ["processing", "completed", "failed"]).default("processing"),
  errorLog: text("errorLog"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  createdBy: int("createdBy"),
});

export type ImportLog = typeof importLogs.$inferSelect;
export type InsertImportLog = typeof importLogs.$inferInsert;

// =====================================================
// EdPEx Enhancement Tables
// =====================================================

/**
 * EdPEx Categories table - หมวด EdPEx (1-7)
 */
export const edpexCategories = mysqlTable("edpex_categories", {
  id: int("id").autoincrement().primaryKey(),
  categoryNumber: int("categoryNumber").notNull().unique(), // 1-7
  nameTh: varchar("nameTh", { length: 255 }).notNull(),
  nameEn: varchar("nameEn", { length: 255 }),
  description: text("description"),
  maxScore: int("maxScore").notNull(), // คะแนนเต็ม
  categoryType: mysqlEnum("categoryType", ["process", "result"]).notNull(), // กระบวนการ หรือ ผลลัพธ์
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type EdpexCategory = typeof edpexCategories.$inferSelect;
export type InsertEdpexCategory = typeof edpexCategories.$inferInsert;

/**
 * EdPEx Items table - หัวข้อย่อยในแต่ละหมวด
 */
export const edpexItems = mysqlTable("edpex_items", {
  id: int("id").autoincrement().primaryKey(),
  edpexCategoryId: int("edpexCategoryId").notNull(),
  itemCode: varchar("itemCode", { length: 20 }).notNull(), // เช่น 1.1, 1.2, 7.1
  nameTh: varchar("nameTh", { length: 500 }).notNull(),
  nameEn: varchar("nameEn", { length: 500 }),
  description: text("description"),
  maxScore: int("maxScore").notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type EdpexItem = typeof edpexItems.$inferSelect;
export type InsertEdpexItem = typeof edpexItems.$inferInsert;

/**
 * EdPEx Questions table - คำถามในแต่ละหัวข้อ
 */
export const edpexQuestions = mysqlTable("edpex_questions", {
  id: int("id").autoincrement().primaryKey(),
  edpexItemId: int("edpexItemId").notNull(),
  questionCode: varchar("questionCode", { length: 20 }).notNull(), // เช่น 1.1ก, 1.1ข
  questionTh: text("questionTh").notNull(),
  questionEn: text("questionEn"),
  questionType: mysqlEnum("questionType", ["how", "what"]).default("how"), // ถามอย่างไร หรือ ถามอะไร
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type EdpexQuestion = typeof edpexQuestions.$inferSelect;
export type InsertEdpexQuestion = typeof edpexQuestions.$inferInsert;

/**
 * Organizational Profile table - โครงร่างองค์กร
 */
export const organizationalProfile = mysqlTable("organizational_profile", {
  id: int("id").autoincrement().primaryKey(),
  fiscalYear: int("fiscalYear").notNull(),
  section: mysqlEnum("section", ["P1", "P2"]).notNull(), // P1: คุณลักษณะ, P2: ความท้าทาย
  subsection: varchar("subsection", { length: 50 }).notNull(), // เช่น P1ก, P1ข, P2ก, P2ข, P2ค
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  updatedBy: int("updatedBy"),
});

export type OrganizationalProfile = typeof organizationalProfile.$inferSelect;
export type InsertOrganizationalProfile = typeof organizationalProfile.$inferInsert;

/**
 * Self Assessment table - การประเมินตนเอง
 */
export const selfAssessments = mysqlTable("self_assessments", {
  id: int("id").autoincrement().primaryKey(),
  fiscalYear: int("fiscalYear").notNull(),
  edpexItemId: int("edpexItemId").notNull(),
  // ADLI criteria for process categories (1-6)
  approachScore: int("approachScore"), // A - Approach (0-100)
  deploymentScore: int("deploymentScore"), // D - Deployment (0-100)
  learningScore: int("learningScore"), // L - Learning (0-100)
  integrationScore: int("integrationScore"), // I - Integration (0-100)
  // LeTCI criteria for results category (7)
  levelScore: int("levelScore"), // Le - Level (0-100)
  trendScore: int("trendScore"), // T - Trend (0-100)
  comparisonScore: int("comparisonScore"), // C - Comparison (0-100)
  integrationResultScore: int("integrationResultScore"), // I - Integration (0-100)
  // Overall
  overallScore: decimal("overallScore", { precision: 5, scale: 2 }), // คะแนนรวม (0-100)
  strengthDescription: text("strengthDescription"), // จุดแข็ง
  ofiDescription: text("ofiDescription"), // โอกาสในการปรับปรุง (OFI)
  status: mysqlEnum("status", ["draft", "submitted", "reviewed", "approved"]).default("draft"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  assessedBy: int("assessedBy"),
  reviewedBy: int("reviewedBy"),
});

export type SelfAssessment = typeof selfAssessments.$inferSelect;
export type InsertSelfAssessment = typeof selfAssessments.$inferInsert;

/**
 * Evidence table - หลักฐาน
 */
export const evidences = mysqlTable("evidences", {
  id: int("id").autoincrement().primaryKey(),
  fiscalYear: int("fiscalYear").notNull(),
  edpexCategoryId: int("edpexCategoryId"),
  edpexItemId: int("edpexItemId"),
  indicatorId: int("indicatorId"),
  selfAssessmentId: int("selfAssessmentId"),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  fileUrl: text("fileUrl"),
  fileKey: varchar("fileKey", { length: 255 }),
  fileName: varchar("fileName", { length: 255 }),
  fileType: varchar("fileType", { length: 100 }),
  fileSize: int("fileSize"),
  evidenceType: mysqlEnum("evidenceType", ["document", "report", "image", "video", "link", "other"]).default("document"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: int("createdBy"),
});

export type Evidence = typeof evidences.$inferSelect;
export type InsertEvidence = typeof evidences.$inferInsert;

/**
 * Action Plans table - แผนปฏิบัติการ/OFI
 */
export const actionPlans = mysqlTable("action_plans", {
  id: int("id").autoincrement().primaryKey(),
  fiscalYear: int("fiscalYear").notNull(),
  edpexCategoryId: int("edpexCategoryId"),
  edpexItemId: int("edpexItemId"),
  selfAssessmentId: int("selfAssessmentId"),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  ofiSource: text("ofiSource"), // ที่มาของ OFI
  actionRequired: text("actionRequired"), // สิ่งที่ต้องดำเนินการ
  responsiblePerson: varchar("responsiblePerson", { length: 255 }),
  responsibleUnit: varchar("responsibleUnit", { length: 255 }),
  startDate: timestamp("startDate"),
  dueDate: timestamp("dueDate"),
  completedDate: timestamp("completedDate"),
  progress: int("progress").default(0), // 0-100%
  status: mysqlEnum("status", ["planned", "in_progress", "completed", "delayed", "cancelled"]).default("planned"),
  priority: mysqlEnum("priority", ["low", "medium", "high", "critical"]).default("medium"),
  outcome: text("outcome"), // ผลลัพธ์ที่ได้
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: int("createdBy"),
  updatedBy: int("updatedBy"),
});

export type ActionPlan = typeof actionPlans.$inferSelect;
export type InsertActionPlan = typeof actionPlans.$inferInsert;

/**
 * Action Plan Updates table - ความคืบหน้าแผนปฏิบัติการ
 */
export const actionPlanUpdates = mysqlTable("action_plan_updates", {
  id: int("id").autoincrement().primaryKey(),
  actionPlanId: int("actionPlanId").notNull(),
  updateDate: timestamp("updateDate").defaultNow().notNull(),
  progressBefore: int("progressBefore"),
  progressAfter: int("progressAfter"),
  description: text("description"),
  createdBy: int("createdBy"),
});

export type ActionPlanUpdate = typeof actionPlanUpdates.$inferSelect;
export type InsertActionPlanUpdate = typeof actionPlanUpdates.$inferInsert;

/**
 * Benchmarking Data table - ข้อมูลเปรียบเทียบ
 */
export const benchmarkingData = mysqlTable("benchmarking_data", {
  id: int("id").autoincrement().primaryKey(),
  fiscalYear: int("fiscalYear").notNull(),
  indicatorId: int("indicatorId"),
  edpexItemId: int("edpexItemId"),
  institutionName: varchar("institutionName", { length: 255 }).notNull(), // ชื่อสถาบันที่เปรียบเทียบ
  institutionType: mysqlEnum("institutionType", ["internal", "national", "international", "best_practice"]).default("national"),
  value: decimal("value", { precision: 15, scale: 4 }),
  valueText: varchar("valueText", { length: 255 }),
  sourceDescription: text("sourceDescription"), // แหล่งที่มาของข้อมูล
  sourceUrl: text("sourceUrl"),
  dataYear: int("dataYear"), // ปีของข้อมูลที่เปรียบเทียบ
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  createdBy: int("createdBy"),
});

export type BenchmarkingData = typeof benchmarkingData.$inferSelect;
export type InsertBenchmarkingData = typeof benchmarkingData.$inferInsert;

/**
 * EdPEx Scoring table - คะแนน EdPEx รายปี
 */
export const edpexScoring = mysqlTable("edpex_scoring", {
  id: int("id").autoincrement().primaryKey(),
  fiscalYear: int("fiscalYear").notNull(),
  edpexCategoryId: int("edpexCategoryId").notNull(),
  rawScore: decimal("rawScore", { precision: 5, scale: 2 }), // คะแนนดิบ (0-100%)
  weightedScore: decimal("weightedScore", { precision: 6, scale: 2 }), // คะแนนถ่วงน้ำหนัก
  maxPossibleScore: int("maxPossibleScore").notNull(), // คะแนนเต็ม
  scoringMethod: mysqlEnum("scoringMethod", ["self_assessment", "external_review", "combined"]).default("self_assessment"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  scoredBy: int("scoredBy"),
});

export type EdpexScoring = typeof edpexScoring.$inferSelect;
export type InsertEdpexScoring = typeof edpexScoring.$inferInsert;

/**
 * EdPEx Total Score table - คะแนนรวม EdPEx รายปี
 */
export const edpexTotalScores = mysqlTable("edpex_total_scores", {
  id: int("id").autoincrement().primaryKey(),
  fiscalYear: int("fiscalYear").notNull().unique(),
  processScore: decimal("processScore", { precision: 6, scale: 2 }), // คะแนนหมวดกระบวนการ (1-6)
  resultScore: decimal("resultScore", { precision: 6, scale: 2 }), // คะแนนหมวดผลลัพธ์ (7)
  totalScore: decimal("totalScore", { precision: 7, scale: 2 }), // คะแนนรวม (0-1000)
  bandLevel: varchar("bandLevel", { length: 50 }), // ระดับ Band เช่น 1-5
  status: mysqlEnum("status", ["draft", "finalized"]).default("draft"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  approvedBy: int("approvedBy"),
});

export type EdpexTotalScore = typeof edpexTotalScores.$inferSelect;
export type InsertEdpexTotalScore = typeof edpexTotalScores.$inferInsert;

/**
 * Gap Analysis table - วิเคราะห์ช่องว่าง
 */
export const gapAnalysis = mysqlTable("gap_analysis", {
  id: int("id").autoincrement().primaryKey(),
  fiscalYear: int("fiscalYear").notNull(),
  edpexCategoryId: int("edpexCategoryId"),
  edpexItemId: int("edpexItemId"),
  indicatorId: int("indicatorId"),
  currentScore: decimal("currentScore", { precision: 5, scale: 2 }),
  targetScore: decimal("targetScore", { precision: 5, scale: 2 }),
  gapScore: decimal("gapScore", { precision: 5, scale: 2 }),
  gapPercentage: decimal("gapPercentage", { precision: 5, scale: 2 }),
  analysisDescription: text("analysisDescription"),
  rootCause: text("rootCause"), // สาเหตุของช่องว่าง
  recommendedActions: text("recommendedActions"), // ข้อเสนอแนะ
  priority: mysqlEnum("priority", ["low", "medium", "high", "critical"]).default("medium"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  analyzedBy: int("analyzedBy"),
});

export type GapAnalysis = typeof gapAnalysis.$inferSelect;
export type InsertGapAnalysis = typeof gapAnalysis.$inferInsert;
