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
  year: int("year").notNull().unique(), // e.g., 2567, 2568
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
  code: varchar("code", { length: 50 }).notNull().unique(), // graduate, research, admin
  nameTh: varchar("nameTh", { length: 255 }).notNull(), // ผลิตบัณฑิต, วิจัยและบริการวิชาการ, บริหารจัดการ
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
  edpexCode: varchar("edpexCode", { length: 50 }), // รหัส EdPEx เช่น 7.1-24
  nameTh: text("nameTh").notNull(), // ชื่อตัวชี้วัดภาษาไทย
  nameEn: text("nameEn"),
  numeratorLabel: varchar("numeratorLabel", { length: 255 }), // ตัวตั้ง
  denominatorLabel: varchar("denominatorLabel", { length: 255 }), // ตัวหาร
  unit: varchar("unit", { length: 100 }), // หน่วย เช่น ร้อยละ, คน, บาท
  targetType: mysqlEnum("targetType", ["min", "max", "exact", "range"]).default("min"), // ประเภทเป้าหมาย
  responsibleUnit: varchar("responsibleUnit", { length: 100 }), // หน่วยงานรับผิดชอบ เช่น กพร, E, แผน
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
  targetText: varchar("targetText", { length: 255 }), // สำหรับเป้าหมายที่เป็นข้อความ เช่น "ไม่น้อยกว่า 4.0"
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
  numerator: decimal("numerator", { precision: 15, scale: 4 }), // ตัวตั้ง
  denominator: decimal("denominator", { precision: 15, scale: 4 }), // ตัวหาร
  actualValue: decimal("actualValue", { precision: 15, scale: 4 }), // ค่าจริง (คำนวณหรือกรอก)
  actualText: text("actualText"), // สำหรับค่าที่เป็นข้อความ
  note: text("note"), // หมายเหตุ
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
