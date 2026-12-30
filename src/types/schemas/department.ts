import { z } from 'zod';

const travelTimeSchema = z.object({
  departmentAId: z.uuid(),
  departmentBId: z.uuid(),
  minutes: z.int32().nonnegative().nullable(),
}).refine(({ departmentAId, departmentBId }) => departmentAId !== departmentBId,
  'Select two different departments');

export const UpdateTravelTimesSchema = z.object({
  travelTimes: z.array(travelTimeSchema).min(1),
});

export type UpdateTravelTimesRequest = z.infer<typeof UpdateTravelTimesSchema>;

export const CreateDepartmentSchema = z.object({
  name: z.string().min(1, 'Department name is required'),
  userId: z.string().uuid('User id must be UUID'),
});

export type CreateDepartmentRequest = z.infer<typeof CreateDepartmentSchema>;

export const DeleteDepartmentSchema = z.object({
  departmentId: z.string().uuid('Department id must be UUID'),
});

export type DeleteDepartmentRequest = z.infer<typeof DeleteDepartmentSchema>;

export const UpdateDepartmentSchema = z.object({
  departmentId: z.string().uuid('Department id must be UUID'),
  name: z.string().min(1, 'Department name is required'),
  userId: z.string().uuid('User id must be UUID').or(z.null()),
});

export type UpdateDepartmentRequest = z.infer<typeof UpdateDepartmentSchema>;

export const GetDepartmentDetailsSchema = z.object({
  departmentId: z.string().uuid('Department id must be UUID'),
});

export type GetDepartmentDetailsRequest = z.infer<typeof GetDepartmentDetailsSchema>;
