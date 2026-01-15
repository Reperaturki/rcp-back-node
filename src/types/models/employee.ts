import { JsonValue } from '@prisma/client/runtime/library';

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
    metadata?: JsonValue;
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
  metadata?: JsonValue;
  createdAt: Date;
  updatedAt: Date;
  department: {
    id: string;
    name: string;
  } | null;
  cards: {
    id: string;
    key: string;
    metadata?: JsonValue;
  }[];
  leaves: {
    id: string;
    startDate: Date;
    endDate: Date;
    isApproved: boolean;
    rejectedAt: Date | null;
    metadata?: JsonValue;
  }[];
  employmentRecords: {
    id: string;
    startDate: Date;
    endDate: Date | null;
    metadata?: JsonValue;
    employmentType: {
      id: string;
      name: string;
      workingHours: number;
      metadata?: JsonValue;
    };
  }[];
  preferredWorkingHours: {
    id: string;
    startDate: Date;
    endDate: Date | null;
    startTime: string;
    metadata?: JsonValue;
  }[];
}

export interface CreateEmployeeResponse {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  departmentId: string | null;
  metadata?: JsonValue;
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateEmployeeResponse {
  id: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  departmentId: string | null;
  metadata?: JsonValue;
  createdAt: Date;
  updatedAt: Date;
}

export interface DeleteEmployeeResponse {
  message: string;
}
