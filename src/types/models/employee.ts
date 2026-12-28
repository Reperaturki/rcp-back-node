import type { Prisma } from '../../generated/prisma/client';

export interface GetAllEmployeesResponse {
  employees: {
    id: string;
    firstName: string;
    middleName: string | null;
    lastName: string;
    department: {
      id: string;
      name: string;
    } | null;
    cards: {
      id: string;
      key: string;
    }[];
    metadata?: Prisma.JsonValue;
    createdAt: Date;
    updatedAt: Date;
  }[];
  count: number;
  offset: number;
  limit: number;
}

export interface GetEmployeesByDepartmentResponse {
  employees: {
    id: string;
    firstName: string;
    middleName: string | null;
    lastName: string;
    department: {
      id: string;
      name: string;
    } | null;
    createdAt: Date;
    updatedAt: Date;
  }[];
}

export interface GetOneEmployeeResponse {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  metadata?: Prisma.JsonValue;
  createdAt: Date;
  updatedAt: Date;
  department: {
    id: string;
    name: string;
  } | null;
  cards: {
    id: string;
    key: string;
    metadata?: Prisma.JsonValue;
  }[];
  leaves: {
    id: string;
    startDate: Date;
    endDate: Date;
    isApproved: boolean;
    rejectedAt: Date | null;
    metadata?: Prisma.JsonValue;
  }[];
  employmentRecords: {
    id: string;
    startDate: Date;
    endDate: Date | null;
    metadata?: Prisma.JsonValue;
    employmentType: {
      id: string;
      name: string;
      workingHours: number;
      metadata?: Prisma.JsonValue;
    };
  }[];
  preferredWorkingHours: {
    id: string;
    startDate: Date;
    endDate: Date | null;
    startTime: string;
    metadata?: Prisma.JsonValue;
  }[];
}

export interface CreateEmployeeResponse {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  departmentId: string | null;
  metadata?: Prisma.JsonValue;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateEmployeeResponse {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  departmentId: string | null;
  metadata?: Prisma.JsonValue;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeleteEmployeeResponse {
  message: string;
}
