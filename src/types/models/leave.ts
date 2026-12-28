import type { Prisma } from '../../generated/prisma/client';
import { PassThrough } from "stream";

export interface RequestForLeaveResponse {
  id: string;
  startDate: Date;
  endDate: Date;
  isApproved: boolean;
  metadata?: Prisma.JsonValue;
  type: string | null;
  reason: string | null;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface AddLeaveResponse {
  id: string;
  startDate: Date;
  endDate: Date;
  isApproved: boolean;
  metadata?: Prisma.JsonValue;
  type: string | null;
  reason: string | null;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface GetLeaveByIdResponse {
  id: string;
  startDate: Date;
  endDate: Date;
  isApproved: boolean;
  metadata?: Prisma.JsonValue;
  type: string | null;
  reason: string | null;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
  updatedAt: Date;
  rejectedAt: Date | null;
}

export interface GetAllLeavesResponse {
  leaves: {
    id: string;
    startDate: Date;
    endDate: Date;
    isApproved: boolean;
    metadata?: Prisma.JsonValue;
    type: string | null;
    employee: {
      id: string;
      firstName: string;
      lastName: string;
      department: {
        id: string;
        name: string;
      } | null;
    };
    createdAt: Date;
    updatedAt: Date;
    rejectedAt: Date | null;
  }[];
}

export interface DisapproveLeaveResponse {
  message: string;
}

export interface ApproveLeaveResponse {
  id: string;
  startDate: Date;
  endDate: Date;
  isApproved: boolean;
  metadata?: Prisma.JsonValue;
  type: string | null;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface UpdateLeaveAdminResponse {
  id: string;
  startDate: Date;
  endDate: Date;
  isApproved: boolean;
  metadata?: Prisma.JsonValue;
  type: string | null;
  reason: string | null;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface DownloadLeaveRequestResponse {
  fileName: string;
  stream: PassThrough;
}

export interface DownloadMonthlyReportOptimaResponse {
  fileName: string;
  stream: PassThrough;
}

export interface GetAllLeavesForMonthResponse {
  leaves: {
    id: string;
    startDate: Date;
    endDate: Date;
    isApproved: boolean;
    metadata?: Prisma.JsonValue;
    type: string | null;
    employee: {
      id: string;
      firstName: string;
      lastName: string;
      department: {
        id: string;
        name: string;
      } | null;
    };
    createdAt: Date;
    updatedAt: Date;
    rejectedAt: Date | null;
  }[];
}
