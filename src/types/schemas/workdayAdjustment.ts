import { z } from "zod";

export const GetAllAdjustmentsSchema = z.object({
  limit: z
    .string()
    .optional()
    .transform((val) => (val !== undefined ? Number(val) : undefined))
    .pipe(
      z.number().min(50, "Minimal limit is 50").max(200, "Maximal limit is 200")
    )
    .optional(),

  offset: z
    .string()
    .optional()
    .transform((val) => (val !== undefined ? Number(val) : undefined))
    .pipe(z.number().min(0, "Minimal offset is 0"))
    .optional(),
  orderBy: z.string().optional(),
  sort: z.string().optional(),
});

export type GetAllAdjusmentsRequest = z.infer<typeof GetAllAdjustmentsSchema>;

export const GetAdjustmentsByMonthSchema = z.object({
  year: z.number({ message: "Year must be number" }),
  month: z
    .number({ message: "Month must be number" })
    .min(1, "Month must be greater or equal 1")
    .max(12, "Month must be less or equal 12"),
});

export type GetAdjustmentsByMonthRequest = z.infer<
  typeof GetAdjustmentsByMonthSchema
>;

export const GetAdjustmentByIdSchema = z.object({
  adjustmentId: z
    .string({ message: "Adjustment ID is required" })
    .uuid("Adjustment ID must be UUID"),
});

export type GetAdjustmentByIdRequest = z.infer<typeof GetAdjustmentByIdSchema>;

export const CreateAdjustmentSchema = z.object({
  date: z
    .string({ message: "Date is required" })
    .min(10, "Date it too short")
    .max(10, "Date is too long")
    .regex(
      new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
      "Invalid date format, expected: YYYY-MM-DD"
    ),
  type: z
    .string({ message: "Type must be string" })
    .refine((type) => type === "EARLY_END" || "LATE_START", {
      message: "Type must be either 'EARLY_END' or 'LATE_START'",
    }),
  time: z
    .string()
    .min(5, "Time is too short")
    .max(5, "Time is too long")
    .regex(
      new RegExp(/^(?:\d{2}):(?:\d{2})/),
      "Invalid time format, expexted: HH:mm (24hour clock)"
    ),
  reason: z.string().optional(),
});

export type CreateAdjustmentRequest = z.infer<typeof CreateAdjustmentSchema>;

export const DeleteAdjustmentSchema = z.object({
  id: z.string({ message: "Id must be string" }).uuid("Id must be uuid"),
});

export type DeleteAdjustmentRequest = z.infer<typeof DeleteAdjustmentSchema>;
