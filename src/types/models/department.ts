import { JsonValue } from '@prisma/client/runtime/library';
import { PassThrough } from 'stream';

export interface GetAllDepartmentsResponse {
  departments: {
    id: string;
    name: string;
    createdAt: Date;
  }[];
}

export interface CreateDepartmentResponse {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date | null;
  deletedAt: Date | null;
}

export interface UpdateDepartmentResponse {
  departmentId: string;
  name: string;
  createdAt: Date;
}

export interface DeleteDepartmentResponse {
  message: string;
}
