import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "./db";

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
});

export type AppRouter = typeof appRouter;
