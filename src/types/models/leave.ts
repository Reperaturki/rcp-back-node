import { JsonValue } from '@prisma/client/runtime/library';

export interface RequestForLeaveResponse {
  id: string;
  startDate: Date;
  endDate: Date;
  isApproved: boolean;
  metadata?: JsonValue;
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
  metadata?: JsonValue;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface GetLeavesForEmployeeResponse {
  id: string;
  startDate: Date;
  endDate: Date;
  isApproved: boolean;
  metadata?: JsonValue;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
  updatedAt: Date;
  rejectedAt: Date | null;
}

export interface GetLeaveByIdResponse {
  id: string;
  startDate: Date;
  endDate: Date;
  isApproved: boolean;
  metadata?: JsonValue;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
  updatedAt: Date;
  rejectedAt: Date | null;
}

export interface GetAllLeaves {
  leaves: {
    id: string;
    startDate: Date;
    endDate: Date;
    isApproved: boolean;
    metadata?: JsonValue;
    employee: {
      id: string;
      firstName: string;
      lastName: string;
    };
    createdAt: Date;
    updatedAt: Date;
    rejectedAt: Date | null;
  }[];
}

export interface RemoveLeaveResponse {
  message: string;
}

export interface UpdateLeaveResponse {
  id: string;
  startDate: Date;
  endDate: Date;
  isApproved: boolean;
  metadata?: JsonValue;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface GetRemainingLeaveForEmployeeResponse {
  usedHours: number;
  remainingHours: number;
}
