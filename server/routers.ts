import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "./db";
import * as excel from "./excel";

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,
  
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // User management
  users: router({
    list: adminProcedure.query(async () => {
      return db.getAllUsers();
    }),
    updateRole: adminProcedure
      .input(z.object({ userId: z.number(), role: z.enum(["user", "admin"]) }))
      .mutation(async ({ input }) => {
        await db.updateUserRole(input.userId, input.role);
        return { success: true };
      }),
  }),

  // Fiscal years
  fiscalYears: router({
    list: publicProcedure.query(async () => {
      return db.getAllFiscalYears();
    }),
    create: adminProcedure
      .input(z.object({ year: z.number() }))
      .mutation(async ({ input }) => {
        const id = await db.createFiscalYear({ year: input.year, isActive: true });
        return { id };
      }),
    init: protectedProcedure.mutation(async () => {
      await db.initDefaultFiscalYears();
      return { success: true };
    }),
  }),

  // Categories
  categories: router({
    list: publicProcedure.query(async () => {
      return db.getAllCategories();
    }),
    init: protectedProcedure.mutation(async () => {
      await db.initDefaultCategories();
      await db.initDefaultSubcategories();
      return { success: true };
    }),
  }),

  // Subcategories
  subcategories: router({
    listByCategory: publicProcedure
      .input(z.object({ categoryId: z.number() }))
      .query(async ({ input }) => {
        return db.getSubcategoriesByCategoryId(input.categoryId);
      }),
    create: adminProcedure
      .input(z.object({
        categoryId: z.number(),
        code: z.string(),
        nameTh: z.string(),
        nameEn: z.string().optional(),
        sortOrder: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createSubcategory(input);
        return { id };
      }),
  }),

  // Indicators
  indicators: router({
    list: publicProcedure.query(async () => {
      return db.getAllIndicators();
    }),
    listByCategory: publicProcedure
      .input(z.object({ categoryId: z.number() }))
      .query(async ({ input }) => {
        return db.getIndicatorsByCategoryId(input.categoryId);
      }),
    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getIndicatorById(input.id);
      }),
    getWithValues: publicProcedure
      .input(z.object({ categoryId: z.number(), fiscalYear: z.number().optional() }))
      .query(async ({ input }) => {
        return db.getIndicatorsWithValues(input.categoryId, input.fiscalYear);
      }),
    create: protectedProcedure
      .input(z.object({
        categoryId: z.number(),
        subcategoryId: z.number().optional(),
        edpexCode: z.string().optional(),
        nameTh: z.string(),
        nameEn: z.string().optional(),
        numeratorLabel: z.string().optional(),
        denominatorLabel: z.string().optional(),
        unit: z.string().optional(),
        targetType: z.enum(["min", "max", "exact", "range"]).optional(),
        responsibleUnit: z.string().optional(),
        sortOrder: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.createIndicator({ ...input, createdBy: ctx.user.id });
        return { id };
      }),
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        data: z.object({
          categoryId: z.number().optional(),
          subcategoryId: z.number().optional(),
          edpexCode: z.string().optional(),
          nameTh: z.string().optional(),
          nameEn: z.string().optional(),
          numeratorLabel: z.string().optional(),
          denominatorLabel: z.string().optional(),
          unit: z.string().optional(),
          targetType: z.enum(["min", "max", "exact", "range"]).optional(),
          responsibleUnit: z.string().optional(),
          isActive: z.boolean().optional(),
          sortOrder: z.number().optional(),
        }),
      }))
      .mutation(async ({ input }) => {
        await db.updateIndicator(input.id, input.data);
        return { success: true };
      }),
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteIndicator(input.id);
        return { success: true };
      }),
  }),

  // Indicator targets
  targets: router({
    listByIndicator: publicProcedure
      .input(z.object({ indicatorId: z.number() }))
      .query(async ({ input }) => {
        return db.getTargetsByIndicatorId(input.indicatorId);
      }),
    upsert: protectedProcedure
      .input(z.object({
        indicatorId: z.number(),
        fiscalYear: z.number(),
        targetValue: z.string().optional(),
        targetText: z.string().optional(),
        targetMin: z.string().optional(),
        targetMax: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        await db.upsertIndicatorTarget({
          indicatorId: input.indicatorId,
          fiscalYear: input.fiscalYear,
          targetValue: input.targetValue,
          targetText: input.targetText,
          targetMin: input.targetMin,
          targetMax: input.targetMax,
        });
        return { success: true };
      }),
  }),

  // Indicator values
  values: router({
    listByIndicator: publicProcedure
      .input(z.object({ indicatorId: z.number() }))
      .query(async ({ input }) => {
        return db.getValuesByIndicatorId(input.indicatorId);
      }),
    listByYear: publicProcedure
      .input(z.object({ fiscalYear: z.number() }))
      .query(async ({ input }) => {
        return db.getValuesByFiscalYear(input.fiscalYear);
      }),
    upsert: protectedProcedure
      .input(z.object({
        indicatorId: z.number(),
        fiscalYear: z.number(),
        numerator: z.string().optional(),
        denominator: z.string().optional(),
        actualValue: z.string().optional(),
        actualText: z.string().optional(),
        note: z.string().optional(),
        status: z.enum(["achieved", "not_achieved", "pending", "na"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.upsertIndicatorValue({
          indicatorId: input.indicatorId,
          fiscalYear: input.fiscalYear,
          numerator: input.numerator,
          denominator: input.denominator,
          actualValue: input.actualValue,
          actualText: input.actualText,
          note: input.note,
          status: input.status,
          createdBy: ctx.user.id,
          updatedBy: ctx.user.id,
        });
        return { id };
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteIndicatorValue(input.id);
        return { success: true };
      }),
  }),

  // Reference links
  links: router({
    listByValue: publicProcedure
      .input(z.object({ indicatorValueId: z.number() }))
      .query(async ({ input }) => {
        return db.getLinksByValueId(input.indicatorValueId);
      }),
    create: protectedProcedure
      .input(z.object({
        indicatorValueId: z.number(),
        url: z.string(),
        title: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createReferenceLink(input);
        return { id };
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteReferenceLink(input.id);
        return { success: true };
      }),
  }),

  // Dashboard
  dashboard: router({
    stats: publicProcedure
      .input(z.object({ fiscalYear: z.number().optional() }).optional())
      .query(async ({ input }) => {
        return db.getDashboardStats(input?.fiscalYear);
      }),
    trend: publicProcedure
      .input(z.object({ categoryId: z.number().optional() }).optional())
      .query(async ({ input }) => {
        return db.getTrendData(input?.categoryId);
      }),
  }),

  // Import logs
  imports: router({
    list: protectedProcedure.query(async () => {
      return db.getImportLogs();
    }),
    create: protectedProcedure
      .input(z.object({
        fileName: z.string(),
        fileUrl: z.string().optional(),
        totalRows: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.createImportLog({ ...input, createdBy: ctx.user.id });
        return { id };
      }),
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        data: z.object({
          successRows: z.number().optional(),
          errorRows: z.number().optional(),
          status: z.enum(["processing", "completed", "failed"]).optional(),
          errorLog: z.string().optional(),
        }),
      }))
      .mutation(async ({ input }) => {
        await db.updateImportLog(input.id, input.data);
        return { success: true };
      }),
  }),

  // Bulk operations for import
  bulk: router({
    createIndicators: adminProcedure
      .input(z.array(z.object({
        categoryId: z.number(),
        subcategoryId: z.number().optional(),
        edpexCode: z.string().optional(),
        nameTh: z.string(),
        nameEn: z.string().optional(),
        numeratorLabel: z.string().optional(),
        denominatorLabel: z.string().optional(),
        unit: z.string().optional(),
        targetType: z.enum(["min", "max", "exact", "range"]).optional(),
        responsibleUnit: z.string().optional(),
        sortOrder: z.number().optional(),
      })))
      .mutation(async ({ input, ctx }) => {
        const ids = [];
        for (const ind of input) {
          const id = await db.createIndicator({ ...ind, createdBy: ctx.user.id });
          ids.push(id);
        }
        return { ids, count: ids.length };
      }),
    createValues: protectedProcedure
      .input(z.array(z.object({
        indicatorId: z.number(),
        fiscalYear: z.number(),
        numerator: z.string().optional(),
        denominator: z.string().optional(),
        actualValue: z.string().optional(),
        actualText: z.string().optional(),
        note: z.string().optional(),
        status: z.enum(["achieved", "not_achieved", "pending", "na"]).optional(),
      })))
      .mutation(async ({ input, ctx }) => {
        let count = 0;
        for (const val of input) {
          await db.upsertIndicatorValue({
            ...val,
            createdBy: ctx.user.id,
            updatedBy: ctx.user.id,
          });
          count++;
        }
        return { count };
      }),
  }),

  // =====================================================
  // EdPEx Enhancement Routes
  // =====================================================

  // EdPEx Categories
  edpexCategories: router({
    list: publicProcedure.query(async () => {
      return db.getAllEdpexCategories();
    }),
    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getEdpexCategoryById(input.id);
      }),
    init: protectedProcedure.mutation(async () => {
      await db.initDefaultEdpexCategories();
      await db.initDefaultEdpexItems();
      return { success: true };
    }),
  }),

  // EdPEx Items
  edpexItems: router({
    list: publicProcedure.query(async () => {
      return db.getAllEdpexItems();
    }),
    listByCategory: publicProcedure
      .input(z.object({ categoryId: z.number() }))
      .query(async ({ input }) => {
        return db.getEdpexItemsByCategoryId(input.categoryId);
      }),
    create: adminProcedure
      .input(z.object({
        edpexCategoryId: z.number(),
        itemCode: z.string(),
        nameTh: z.string(),
        nameEn: z.string().optional(),
        description: z.string().optional(),
        maxScore: z.number(),
        sortOrder: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createEdpexItem(input);
        return { id };
      }),
  }),

  // Organizational Profile
  organizationalProfile: router({
    get: publicProcedure
      .input(z.object({ fiscalYear: z.number() }))
      .query(async ({ input }) => {
        return db.getOrganizationalProfile(input.fiscalYear);
      }),
    upsert: protectedProcedure
      .input(z.object({
        fiscalYear: z.number(),
        section: z.enum(["P1", "P2"]),
        subsection: z.string(),
        title: z.string(),
        content: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.upsertOrganizationalProfile({ ...input, updatedBy: ctx.user.id });
        return { id };
      }),
    init: protectedProcedure
      .input(z.object({ fiscalYear: z.number() }))
      .mutation(async ({ input }) => {
        await db.initDefaultOrganizationalProfile(input.fiscalYear);
        return { success: true };
      }),
  }),

  // Self Assessment
  selfAssessment: router({
    listByYear: publicProcedure
      .input(z.object({ fiscalYear: z.number() }))
      .query(async ({ input }) => {
        return db.getSelfAssessmentsByYear(input.fiscalYear);
      }),
    getByItemAndYear: publicProcedure
      .input(z.object({ edpexItemId: z.number(), fiscalYear: z.number() }))
      .query(async ({ input }) => {
        return db.getSelfAssessmentByItemAndYear(input.edpexItemId, input.fiscalYear);
      }),
    upsert: protectedProcedure
      .input(z.object({
        fiscalYear: z.number(),
        edpexItemId: z.number(),
        approachScore: z.number().optional(),
        deploymentScore: z.number().optional(),
        learningScore: z.number().optional(),
        integrationScore: z.number().optional(),
        levelScore: z.number().optional(),
        trendScore: z.number().optional(),
        comparisonScore: z.number().optional(),
        integrationResultScore: z.number().optional(),
        strengthDescription: z.string().optional(),
        ofiDescription: z.string().optional(),
        status: z.enum(["draft", "submitted", "reviewed", "approved"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.upsertSelfAssessment({ ...input, assessedBy: ctx.user.id });
        return { id };
      }),
  }),

  // Evidence Management
  evidence: router({
    listByYear: publicProcedure
      .input(z.object({ fiscalYear: z.number() }))
      .query(async ({ input }) => {
        return db.getEvidencesByYear(input.fiscalYear);
      }),
    listByCategory: publicProcedure
      .input(z.object({ edpexCategoryId: z.number(), fiscalYear: z.number().optional() }))
      .query(async ({ input }) => {
        return db.getEvidencesByCategory(input.edpexCategoryId, input.fiscalYear);
      }),
    create: protectedProcedure
      .input(z.object({
        fiscalYear: z.number(),
        edpexCategoryId: z.number().optional(),
        edpexItemId: z.number().optional(),
        indicatorId: z.number().optional(),
        selfAssessmentId: z.number().optional(),
        title: z.string(),
        description: z.string().optional(),
        fileUrl: z.string().optional(),
        fileKey: z.string().optional(),
        fileName: z.string().optional(),
        fileType: z.string().optional(),
        fileSize: z.number().optional(),
        evidenceType: z.enum(["document", "report", "image", "video", "link", "other"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.createEvidence({ ...input, createdBy: ctx.user.id });
        return { id };
      }),
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        data: z.object({
          title: z.string().optional(),
          description: z.string().optional(),
          fileUrl: z.string().optional(),
          evidenceType: z.enum(["document", "report", "image", "video", "link", "other"]).optional(),
        }),
      }))
      .mutation(async ({ input }) => {
        await db.updateEvidence(input.id, input.data);
        return { success: true };
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteEvidence(input.id);
        return { success: true };
      }),
  }),

  // Action Plans / OFI
  actionPlan: router({
    listByYear: publicProcedure
      .input(z.object({ fiscalYear: z.number() }))
      .query(async ({ input }) => {
        return db.getActionPlansByYear(input.fiscalYear);
      }),
    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return db.getActionPlanById(input.id);
      }),
    create: protectedProcedure
      .input(z.object({
        fiscalYear: z.number(),
        edpexCategoryId: z.number().optional(),
        edpexItemId: z.number().optional(),
        selfAssessmentId: z.number().optional(),
        title: z.string(),
        description: z.string().optional(),
        ofiSource: z.string().optional(),
        actionRequired: z.string().optional(),
        responsiblePerson: z.string().optional(),
        responsibleUnit: z.string().optional(),
        startDate: z.string().optional(),
        dueDate: z.string().optional(),
        priority: z.enum(["low", "medium", "high", "critical"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.createActionPlan({
          ...input,
          startDate: input.startDate ? new Date(input.startDate) : undefined,
          dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
          createdBy: ctx.user.id,
        });
        return { id };
      }),
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        data: z.object({
          title: z.string().optional(),
          description: z.string().optional(),
          actionRequired: z.string().optional(),
          responsiblePerson: z.string().optional(),
          responsibleUnit: z.string().optional(),
          dueDate: z.string().optional(),
          progress: z.number().optional(),
          status: z.enum(["planned", "in_progress", "completed", "delayed", "cancelled"]).optional(),
          priority: z.enum(["low", "medium", "high", "critical"]).optional(),
          outcome: z.string().optional(),
        }),
      }))
      .mutation(async ({ input, ctx }) => {
        await db.updateActionPlan(input.id, {
          ...input.data,
          dueDate: input.data.dueDate ? new Date(input.data.dueDate) : undefined,
          updatedBy: ctx.user.id,
        });
        return { success: true };
      }),
    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteActionPlan(input.id);
        return { success: true };
      }),
    addUpdate: protectedProcedure
      .input(z.object({
        actionPlanId: z.number(),
        progressBefore: z.number().optional(),
        progressAfter: z.number().optional(),
        description: z.string().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.createActionPlanUpdate({ ...input, createdBy: ctx.user.id });
        return { id };
      }),
    getUpdates: publicProcedure
      .input(z.object({ actionPlanId: z.number() }))
      .query(async ({ input }) => {
        return db.getActionPlanUpdates(input.actionPlanId);
      }),
  }),

  // Benchmarking
  benchmarking: router({
    listByYear: publicProcedure
      .input(z.object({ fiscalYear: z.number() }))
      .query(async ({ input }) => {
        return db.getBenchmarkingByYear(input.fiscalYear);
      }),
    listByIndicator: publicProcedure
      .input(z.object({ indicatorId: z.number() }))
      .query(async ({ input }) => {
        return db.getBenchmarkingByIndicator(input.indicatorId);
      }),
    create: protectedProcedure
      .input(z.object({
        fiscalYear: z.number(),
        indicatorId: z.number().optional(),
        edpexItemId: z.number().optional(),
        institutionName: z.string(),
        institutionType: z.enum(["internal", "national", "international", "best_practice"]).optional(),
        value: z.string().optional(),
        valueText: z.string().optional(),
        sourceDescription: z.string().optional(),
        sourceUrl: z.string().optional(),
        dataYear: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.createBenchmarking({ ...input, createdBy: ctx.user.id });
        return { id };
      }),
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        data: z.object({
          institutionName: z.string().optional(),
          institutionType: z.enum(["internal", "national", "international", "best_practice"]).optional(),
          value: z.string().optional(),
          valueText: z.string().optional(),
          sourceDescription: z.string().optional(),
          sourceUrl: z.string().optional(),
        }),
      }))
      .mutation(async ({ input }) => {
        await db.updateBenchmarking(input.id, input.data);
        return { success: true };
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteBenchmarking(input.id);
        return { success: true };
      }),
  }),

  // EdPEx Scoring
  edpexScoring: router({
    listByYear: publicProcedure
      .input(z.object({ fiscalYear: z.number() }))
      .query(async ({ input }) => {
        return db.getEdpexScoringByYear(input.fiscalYear);
      }),
    getTotalScore: publicProcedure
      .input(z.object({ fiscalYear: z.number() }))
      .query(async ({ input }) => {
        return db.getEdpexTotalScore(input.fiscalYear);
      }),
    calculate: protectedProcedure
      .input(z.object({ fiscalYear: z.number() }))
      .mutation(async ({ input }) => {
        return db.calculateEdpexScores(input.fiscalYear);
      }),
  }),

  // Gap Analysis
  gapAnalysis: router({
    listByYear: publicProcedure
      .input(z.object({ fiscalYear: z.number() }))
      .query(async ({ input }) => {
        return db.getGapAnalysisByYear(input.fiscalYear);
      }),
    create: protectedProcedure
      .input(z.object({
        fiscalYear: z.number(),
        edpexCategoryId: z.number().optional(),
        edpexItemId: z.number().optional(),
        indicatorId: z.number().optional(),
        currentScore: z.string().optional(),
        targetScore: z.string().optional(),
        gapScore: z.string().optional(),
        gapPercentage: z.string().optional(),
        analysisDescription: z.string().optional(),
        rootCause: z.string().optional(),
        recommendedActions: z.string().optional(),
        priority: z.enum(["low", "medium", "high", "critical"]).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const id = await db.createGapAnalysis({ ...input, analyzedBy: ctx.user.id });
        return { id };
      }),
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        data: z.object({
          analysisDescription: z.string().optional(),
          rootCause: z.string().optional(),
          recommendedActions: z.string().optional(),
          priority: z.enum(["low", "medium", "high", "critical"]).optional(),
        }),
      }))
      .mutation(async ({ input }) => {
        await db.updateGapAnalysis(input.id, input.data);
        return { success: true };
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteGapAnalysis(input.id);
        return { success: true };
      }),
    generate: protectedProcedure
      .input(z.object({ fiscalYear: z.number(), targetScore: z.number().optional() }))
      .mutation(async ({ input }) => {
        return db.generateGapAnalysis(input.fiscalYear, input.targetScore);
      }),
  }),

  // EdPEx Dashboard
  edpexDashboard: router({
    stats: publicProcedure
      .input(z.object({ fiscalYear: z.number() }))
      .query(async ({ input }) => {
        return db.getEdpexDashboardStats(input.fiscalYear);
      }),
  }),

  // Excel Import/Export
  excel: router({
    // Parse Excel file and return preview data
    parseFile: protectedProcedure
      .input(z.object({
        fileData: z.string(), // Base64 encoded file
        sheetName: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const buffer = Buffer.from(input.fileData, 'base64');
        const sheetNames = excel.getSheetNames(buffer);
        const data = excel.parseExcelBuffer(buffer, input.sheetName);
        const result = excel.parseIndicatorData(data);
        return {
          sheetNames,
          preview: result,
        };
      }),

    // Import indicators from parsed data
    importIndicators: protectedProcedure
      .input(z.object({
        categoryId: z.number(),
        fiscalYear: z.number(),
        data: z.array(z.object({
          code: z.string().nullable().optional(),
          nameTh: z.string(),
          nameEn: z.string().nullable().optional(),
          numeratorLabel: z.string().nullable().optional(),
          denominatorLabel: z.string().nullable().optional(),
          unit: z.string().nullable().optional(),
          targetValue: z.string().nullable().optional(),
          actualValue: z.string().nullable().optional(),
          responsibleUnit: z.string().nullable().optional(),
        })),
      }))
      .mutation(async ({ input, ctx }) => {
        let success = 0;
        let failed = 0;
        const errors: string[] = [];

        for (let i = 0; i < input.data.length; i++) {
          const row = input.data[i];
          try {
            // Create indicator
            const indicatorId = await db.createIndicator({
              categoryId: input.categoryId,
              edpexCode: row.code || undefined,
              nameTh: row.nameTh,
              nameEn: row.nameEn || undefined,
              numeratorLabel: row.numeratorLabel || undefined,
              denominatorLabel: row.denominatorLabel || undefined,
              unit: row.unit || undefined,
              responsibleUnit: row.responsibleUnit || undefined,
              createdBy: ctx.user.id ?? 0,
            });

            // Create target if provided
            if (row.targetValue && indicatorId) {
              await db.upsertIndicatorTarget({
                indicatorId: indicatorId as number,
                fiscalYear: input.fiscalYear,
                targetValue: row.targetValue,
              });
            }

            // Create value if provided
            if (row.actualValue && indicatorId) {
              await db.upsertIndicatorValue({
                indicatorId: indicatorId as number,
                fiscalYear: input.fiscalYear,
                actualValue: row.actualValue,
                createdBy: ctx.user.id ?? 0,
                updatedBy: ctx.user.id ?? 0,
              });
            }

            success++;
          } catch (error) {
            failed++;
            errors.push(`แถวที่ ${i + 2}: ${error instanceof Error ? error.message : 'เกิดข้อผิดพลาด'}`);
          }
        }

        return { success, failed, errors };
      }),

    // Export indicators to Excel
    exportIndicators: protectedProcedure
      .input(z.object({
        categoryId: z.number().optional(),
        fiscalYear: z.number(),
      }))
      .mutation(async ({ input }) => {
        const indicators = input.categoryId
          ? await db.getIndicatorsWithValues(input.categoryId, input.fiscalYear)
          : await db.getAllIndicators();

        const reportData = indicators.map((ind: any) => ({
          category: ind.categoryName || '',
          subcategory: ind.subcategoryName || '',
          indicatorName: ind.nameTh,
          target: ind.targetValue || '-',
          actual: ind.actualValue || '-',
          percentage: ind.percentage ? `${ind.percentage}%` : '-',
          status: ind.status || 'pending',
        }));

        const buffer = excel.generateReportExcel(reportData, 'รายงานตัวชี้วัด');
        return {
          data: buffer.toString('base64'),
          filename: `report_${input.fiscalYear}.xlsx`,
        };
      }),

    // Export EdPEx scores to Excel
    exportEdpexScores: protectedProcedure
      .input(z.object({ fiscalYear: z.number() }))
      .mutation(async ({ input }) => {
        const scores = await db.getEdpexScoringByYear(input.fiscalYear);
        const categories = await db.getAllEdpexCategories();
        const items = await db.getAllEdpexItems();

        const reportData = scores.map((score: any) => {
          const item = items.find((i: any) => i.id === score.edpexItemId);
          const category = categories.find((c: any) => c.id === item?.edpexCategoryId);
          return {
            category: category?.categoryNumber?.toString() || '',
            categoryName: category?.nameTh || '',
            itemCode: item?.itemCode || '',
            itemName: item?.nameTh || '',
            score: score.rawScore || 0,
            maxScore: item?.maxScore || 0,
            percentage: item?.maxScore ? ((score.rawScore || 0) / item.maxScore) * 100 : 0,
          };
        });

        const buffer = excel.generateEdpexScoreExcel(reportData);
        return {
          data: buffer.toString('base64'),
          filename: `edpex_scores_${input.fiscalYear}.xlsx`,
        };
      }),

    // Download template
    downloadTemplate: publicProcedure.query(() => {
      const buffer = excel.generateIndicatorTemplate();
      return {
        data: buffer.toString('base64'),
        filename: 'template_indicators.xlsx',
      };
    }),
  }),
});

export type AppRouter = typeof appRouter;
