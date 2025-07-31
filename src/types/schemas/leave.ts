import { z } from 'zod';

export const RequestForLeaveSchema = z
  .object({
    employeeId: z
      .string({ message: 'Employee id must be string' })
      .uuid('Employee id must be uuid'),
    startDate: z
      .string({ message: 'Date must be string' })
      .min(10, 'Start date it too short')
      .max(10, 'Start Date is too long')
      .regex(
        new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
        'Invalid start date format, expected: YYYY-MM-DD'
      ),
    endDate: z
      .string({ message: 'Date must be string' })
      .min(10, 'End date it too short')
      .max(10, 'End date is too long')
      .regex(
        new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
        'Invalid end date format, expected: YYYY-MM-DD'
      ),
  })
  .refine(
    (data) => {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      return start <= end;
    },
    {
      message: 'Start date must be before end date',
      path: ['startDate'],
    }
  );

export type RequestForLeaveRequest = z.infer<typeof RequestForLeaveSchema>;

export const AddLeaveSchema = z
  .object({
    employeeId: z
      .string({ message: 'Employee id must be string' })
      .uuid('Employee id must be uuid'),
    startDate: z
      .string({ message: 'Date must be string' })
      .min(10, 'Start date it too short')
      .max(10, 'Start Date is too long')
      .regex(
        new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
        'Invalid start date format, expected: YYYY-MM-DD'
      ),
    endDate: z
      .string({ message: 'Date must be string' })
      .min(10, 'End date it too short')
      .max(10, 'End date is too long')
      .regex(
        new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
        'Invalid end date format, expected: YYYY-MM-DD'
      ),
  })
  .refine(
    (data) => {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      return start <= end;
    },
    {
      message: 'Start date must be before end date',
      path: ['startDate'],
    }
  );

export type AddLeaveRequest = z.infer<typeof AddLeaveSchema>;

export const GetLeaveByIdSchema = z.object({
  leaveId: z
    .string({ message: 'Leave ID is required' })
    .uuid('Leave ID must be UUID'),
});

export type GetLeaveByIdRequest = z.infer<typeof GetLeaveByIdSchema>;

export const DisapproveLeaveSchema = z.object({
  leaveId: z
    .string({ message: 'Leave id must be string' })
    .uuid('Leave id must be UUID'),
});

export type DisapproveLeaveRequest = z.infer<typeof DisapproveLeaveSchema>;

export const ApproveLeaveSchema = z.object({
  leaveId: z
    .string({ message: 'Leave id must be string' })
    .uuid('Leave id must be UUID'),
});

export type ApproveLeaveRequest = z.infer<typeof ApproveLeaveSchema>;

export const UpdateLeaveAdminSchema = z
  .object({
    leaveId: z
      .string({ message: 'Leave id must be string' })
      .uuid('Leave id must be UUID'),
    newStatus: z.enum(['APPROVED', 'PENDING', 'DISAPPROVED'], {
      required_error: 'Status is required',
      invalid_type_error: 'Invalid status type',
    }),
    startDate: z
      .string({ message: 'Date must be string' })
      .min(10, 'Start date it too short')
      .max(10, 'Start Date is too long')
      .regex(
        new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
        'Invalid start date format, expected: YYYY-MM-DD'
      ),
    endDate: z
      .string({ message: 'Date must be string' })
      .min(10, 'End date it too short')
      .max(10, 'End date is too long')
      .regex(
        new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
        'Invalid end date format, expected: YYYY-MM-DD'
      ),
  })
  .refine(
    (data) => {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      return start < end;
    },
    {
      message: 'Start date must be before end date',
      path: ['startDate'],
    }
  );

export type UpdateLeaveAdminRequest = z.infer<typeof UpdateLeaveAdminSchema>;

export const GenerateLeaveRequestSchema = z.object({
  leaveId: z
    .string({ message: 'Leave id must be string' })
    .uuid('Leave id must be UUID'),
});

export type GenerateLeaveRequestRequest = z.infer<typeof GenerateLeaveRequestSchema>;

export const GenerateMonthlyReportOptimaSchema = z.object({
  year: z
    .string()
    .regex(new RegExp(/^(?:\d{4})/), 'Invalid year format, must have four digits'),
  month: z
    .string()
    .regex(
      new RegExp(/^(?:0[1-9]|1[0-2])/),
      'Invalid month format, must have two digits'
    ),
});

export type GenerateMonthlyReportOptimaRequest = z.infer<
  typeof GenerateMonthlyReportOptimaSchema
>;
