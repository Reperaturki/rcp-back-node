import type { Prisma } from '../../generated/prisma/client';
import { PassThrough } from 'stream';

export interface RegisterAttendanceRequest {
  cardKey: string;
  readerId: string;
  dateTimeRead: number;
}

interface AttendanceTime {
  id: string;
  timestamp: Date;
  adjustedTimestamp: Date;
  outsideDepartment: boolean;
  travelMinutes: number | null;
}

export interface RegisterAttendanceResponse extends AttendanceTime {
  card: {
    id: string;
    metadata?: Prisma.JsonValue;
    key: string;
  };
  reader: {
    id: string;
    type: string;
    metadata?: Prisma.JsonValue;
    name: string;
  };
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    metadata?: Prisma.JsonValue;
  } | null;
  metadata?: Prisma.JsonValue;
}

export interface DeleteAttendanceResponse {
  message: string;
}

export interface GetAttendanceForEmployeeResponse {
  attendances: (AttendanceTime & {
    card: {
      id: string;
      key: string;
      metadata?: Prisma.JsonValue;
    };
    reader: {
      id: string;
      name: string;
      type: string;
      metadata?: Prisma.JsonValue;
    };
    metadata?: Prisma.JsonValue;
  })[];
  count: number;
  offset: number;
  limit: number;
}

export interface GetMonthlyAttendanceForEmployeeResponse {
  attendances: (AttendanceTime & {
    card: {
      id: string;
      key: string;
      metadata?: Prisma.JsonValue;
    };
    reader: {
      id: string;
      name: string;
      type: string;
      metadata?: Prisma.JsonValue;
    };
    metadata?: Prisma.JsonValue;
  })[];
  count: number;
  offset: number;
  limit: number;
}

export interface CalculateWorkHoursResponse {
  entry: string;
  exit: string;
  hoursWorked: number;
  minutesWorked: number;
  shortBreakMinutes: number;
  travelMinutes: number;
  missingMinutes: number;
  projectedExitTime: string;
  normStatus: string;
  normMessage: string;
  adjustedEndTime: string;
}

export interface CalculateDailyNormResponse {
  requiredMinutes: number;
  requiredHours: number;
  adjustedStartTime: string;
  adjustedEndTime: string;
  isHoliday: boolean;
  isWeekend: boolean;
  totalLeaveMinutes: number;
}

export interface CalculateMonthlyNormResponse {
  requiredMonthlyHours: number;
  requiredMonthlyMinutes: number;
  days: Record<string, any>;
}

export interface GetMonthlySummaryResponse {
  totalWorkedHours: number;
  totalRequiredHours: number;
  overtimeHours: number;
}

export interface GetMonthlyReportResponse {
  // reportData: Record<string, any>;
  reportData: {
    date: string;
    type: string;
    requiredHours: number;
    requiredMinutes: number;
    workedHours: number;
    workedMinutes: number;
    shortBreakTime: number;
    travelMinutes: number;
    startTime: string;
    endTime: string;
    leaveHours: number;
    leaveMinutes: number;
  }[];
  totalWorkedHours: number;
  totalWorkedMinutes: number;
  requiredMonthlyHours: number;
  requiredMonthlyMinutes: number;
  totalDeficitHours: number;
  totalDeficitMinutes: number;
  overtimeWeekdaysHours: number;
  overtimeWeekdaysMinutes: number;
  overtimeSaturdaysHours: number;
  overtimeSaturdaysMinutes: number;
  finalOvertimeHours: number;
  finalOvertimeMinutes: number;
  missingNormHours: number;
  missingNormMinutes: number;
  totalLeaveHours: number;
  totalLeaveMinutes: number;
}

export interface DownloadMonthlyReportResponse {
  fileName: string;
  stream: PassThrough;
}
export interface DownloadMonthlyReportForEveryoneResponse {
  fileName: string;
  stream: PassThrough;
}

export interface DownloadMonthlyAttendanceListResponse {
  fileName: string;
  stream: PassThrough;
}

export interface DownloadMonthlyAttendanceListForEveryoneResponse {
  fileName: string;
  stream: PassThrough;
}

export interface DownloadMonthlySummaryResponse {
  fileName: string;
  stream: PassThrough;
}

export interface GetUnregisteredCardReadsResponse {
  cardKey: string;
  readerId: string;
  timestamp: number;
  reason: string;
}

export interface GetAttendanceForDateResponse {
  attendances: (AttendanceTime & {
    employee: {
      id: string;
      firstName: string;
      lastName: string;
    } | null;
    card: {
      id: string;
      key: string;
      metadata?: Prisma.JsonValue;
    };
    reader: {
      id: string;
      name: string;
      type: string;
      metadata?: Prisma.JsonValue;
    };
    metadata?: Prisma.JsonValue;
  })[];
}
