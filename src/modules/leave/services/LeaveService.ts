import { EmailService } from "../../../modules/notification/services/EmailService";
import { prisma } from "../../../config/database";
import { AppError, ErrorNames } from "../../../errors/errorHandler";
import {
  RequestForLeaveResponse,
  DisapproveLeaveResponse,
  ApproveLeaveResponse,
  GetLeaveByIdResponse,
  GetAllLeavesResponse,
  AddLeaveResponse,
  UpdateLeaveAdminResponse,
  DownloadLeaveRequestResponse,
  DownloadMonthlyReportOptimaResponse,
  GetAllLeavesForMonthResponse,
} from "../../../types/models/leave";
import { Prisma } from "@prisma/client";
import path from "path";
import fs from "fs";
import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import { TimeUtilities } from "../../../utils/timeUtils";
import { Readable, PassThrough } from "stream";
import * as ExcelJS from "exceljs";
import { LeaveStatuses } from "../../../constants/leaveStatus";
import { LeaveTypes, LeaveTypesLabels } from "../../../constants/leaveTypes";

export class LeaveService {
  static async requestForLeave(
    employeeId: string,
    startDate: string,
    endDate: string,
    type: LeaveTypes,
    reason?: string
  ): Promise<RequestForLeaveResponse> {
    const startDateFormatted = new Date(startDate);
    const endDateFormatted = new Date(endDate);
    endDateFormatted.setUTCHours(23, 59, 59, 999);

    const result = await Promise.allSettled([
      await prisma.leave.findFirst({
        where: {
          employeeId,
          rejectedAt: null,
          startDate: { lte: endDateFormatted },
          endDate: { gte: startDateFormatted },
        },
      }),
      prisma.employmentRecord.findFirst({
        where: {
          employeeId,
          deletedAt: null,
          OR: [{ endDate: null }, { endDate: { gte: endDateFormatted } }],
        },
        select: {
          id: true,
          employmentType: {
            select: {
              workingHours: true,
            },
          },
        },
      }),
    ]);

    if (result[0].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching leaves, promise rejected: ${result[0].reason}`
      );
    }

    const existingLeave = result[0].value;

    if (result[1].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching employment record, promise rejected: ${result[1].reason}`
      );
    }

    const employmentRecord = result[1].value;

    if (existingLeave) {
      throw new AppError(
        ErrorNames.CONFLICT,
        409,
        "Leave already exists for this date."
      );
    }

    if (!employmentRecord) {
      throw new AppError(
        ErrorNames.FORBIDDEN,
        403,
        "No active employment for employee, can't assign leave"
      );
    }

    const newLeave = await prisma.leave.create({
      data: {
        employeeId,
        startDate: startDateFormatted,
        endDate: endDateFormatted,
        type,
        reason: type === LeaveTypes.BEREAVEMENT ? reason ?? null : null,
      },
      select: {
        id: true,
        startDate: true,
        endDate: true,
        isApproved: true,
        metadata: true,
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        createdAt: true,
        updatedAt: true,
        type: true,
        reason: true,
      },
    });

    const leaveManagers = await prisma.user.findMany({
      where: {
        role: {
          name: "leavesManager",
        },
      },
    });

    leaveManagers.forEach((manager) => {
      EmailService.sendEmail(
        manager.email,
        "Nowy wniosek urlopowy",
        "new-leave",
        {
          employeeName: `${newLeave.employee.firstName} ${newLeave.employee.lastName}`,
          managerName: `${manager.username}`,
        }
      );
    });

    return newLeave;
  }

  static async addLeave(
    employeeId: string,
    startDate: string,
    endDate: string,
    type: LeaveTypes,
    reason?: string
  ): Promise<AddLeaveResponse> {
    const startDateFormatted = new Date(startDate);
    const endDateFormatted = new Date(endDate);
    endDateFormatted.setUTCHours(23, 59, 59, 999);

    const result = await Promise.allSettled([
      await prisma.leave.findFirst({
        where: {
          employeeId,
          rejectedAt: null,
          startDate: { lte: endDateFormatted },
          endDate: { gte: startDateFormatted },
        },
      }),
      prisma.employmentRecord.findFirst({
        where: {
          employeeId,
          deletedAt: null,
          OR: [{ endDate: null }, { endDate: { gte: endDateFormatted } }],
        },
        select: {
          id: true,
          employmentType: {
            select: {
              workingHours: true,
            },
          },
        },
      }),
    ]);

    if (result[0].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching leaves, promise rejected: ${result[0].reason}`
      );
    }

    const existingLeave = result[0].value;

    if (result[1].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching employment record, promise rejected: ${result[1].reason}`
      );
    }

    const employmentRecord = result[1].value;

    if (existingLeave) {
      throw new AppError(
        ErrorNames.CONFLICT,
        409,
        "Leave already exists for this date."
      );
    }

    if (!employmentRecord) {
      throw new AppError(
        ErrorNames.FORBIDDEN,
        403,
        "No active employment for employee, can't assign leave"
      );
    }

    return await prisma.leave.create({
      data: {
        employeeId,
        startDate: startDateFormatted,
        endDate: endDateFormatted,
        isApproved: true,
        type,
        reason: type === LeaveTypes.BEREAVEMENT ? reason ?? null : null,
      },
      select: {
        id: true,
        startDate: true,
        endDate: true,
        isApproved: true,
        metadata: true,
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        createdAt: true,
        updatedAt: true,
        type: true,
        reason: true,
      },
    });
  }

  static async getAllLeaves(
    limit: number | undefined,
    offset: number | undefined
  ): Promise<GetAllLeavesResponse> {
    const now = new Date();
    const from = new Date(now.getFullYear() - 1, now.getMonth(), 1);
    const leaves = await prisma.leave.findMany({
      where: {
        createdAt: {
          gte: from,
          lt: now,
        },
      },
      select: {
        id: true,
        startDate: true,
        endDate: true,
        isApproved: true,
        metadata: true,
        type: true,
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            department: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        createdAt: true,
        updatedAt: true,
        rejectedAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: limit,
      skip: offset,
    });

    return { leaves };
  }

  static async generateLeaveRequestDOC(
    leaveId: string
  ): Promise<DownloadLeaveRequestResponse> {
    const existingLeave = await prisma.leave.findUnique({
      where: {
        id: leaveId,
      },
      include: {
        employee: true,
      },
    });

    if (!existingLeave) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Leave not found."
      );
    }

    const { totalDays, workingDays } =
      TimeUtilities.countWorkingDaysWithHolidays(
        existingLeave.startDate,
        existingLeave.endDate
      );

    const templatePath = path.resolve(
      __dirname,
      "../../../templates/doc/leaveRequest.docx"
    );
    const templateContent = fs.readFileSync(templatePath, "binary");

    const zip = new PizZip(templateContent);
    const doc = new Docxtemplater(zip);

    doc.render({
      lastName: existingLeave.employee.lastName,
      firstName: existingLeave.employee.firstName,
      currentDate: new Date().toLocaleDateString("pl-PL").slice(0, 10),
      startDate: new Date(existingLeave.startDate).toISOString().slice(0, 10),
      endDate: new Date(existingLeave.endDate).toISOString().slice(0, 10),
      workdaysAmount: workingDays,
      daysAmount: totalDays,
      leaveType:
        LeaveTypesLabels[existingLeave.type as LeaveTypes] ??
        "Nieznany typ urlopu",
      leaveReason:
        existingLeave.type === LeaveTypes.BEREAVEMENT
          ? existingLeave.reason
          : "Nie dotyczy",
    });

    // Generujemy plik jako buffer
    const buffer = doc.getZip().generate({ type: "nodebuffer" });

    const stream = new PassThrough();
    stream.end(buffer);

    return {
      fileName: `leave_request_${leaveId}`,
      stream,
    };
  }

  static async generateMonthlyReportOptimaXLSX(
    year: number,
    month: number
  ): Promise<DownloadMonthlyReportOptimaResponse> {
    const startOfMonthFormatted = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const endOfMonthFormatted = new Date(year, month, 0, 23, 59, 59, 999);

    const headers = [
      "Kod",
      "Nazwisko",
      "Imie",
      "Nazwa_do_importu",
      "Data_od",
      "Data_do",
      "Przyczyna",
      "Nieobecnosc_na_czesc_dnia",
      "Urlop_na_zadanie",
    ];

    const existingLeaves = await prisma.leave.findMany({
      where: {
        startDate: {
          lte: endOfMonthFormatted,
        },
        endDate: {
          gte: startOfMonthFormatted,
        },
        isApproved: true,
        rejectedAt: null,
      },
      include: {
        employee: true,
      },
    });

    if (!existingLeaves) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Leaves not found."
      );
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Nieobecnosci");

    const headerRow = sheet.addRow(headers);
    headerRow.eachCell((cell) => {
      cell.numFmt = "@";
    });

    existingLeaves.forEach((leave) => {
      const acronym = `${leave.employee.lastName} ${leave.employee.firstName}`
        .toUpperCase()
        .slice(0, 21);
      const leaveType = leave.type;
      const reason = leave.reason ?? "Nie dotyczy";
      const startDateFormatted = TimeUtilities.formatDateYYYYMMDD(
        leave.startDate
      );
      const endDateFormatted = TimeUtilities.formatDateYYYYMMDD(leave.endDate);
      const row = sheet.addRow([
        acronym,
        leave.employee.lastName.toUpperCase(),
        leave.employee.firstName.toUpperCase(),
        leaveType,
        startDateFormatted,
        endDateFormatted,
        reason,
        "",
        "",
      ]);

      row.eachCell((cell) => {
        cell.numFmt = "@";
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const stream = new PassThrough();
    stream.end(buffer);

    return {
      stream,
      fileName: `monthly_leave_report_OPTIMA_${year}_${month}.xlsx`,
    };
  }

  static async getById(leaveId: string): Promise<GetLeaveByIdResponse> {
    const leave = await prisma.leave.findUnique({
      where: { id: leaveId },
      select: {
        id: true,
        startDate: true,
        endDate: true,
        isApproved: true,
        metadata: true,
        type: true,
        reason: true,
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        createdAt: true,
        updatedAt: true,
        rejectedAt: true,
      },
    });

    if (!leave) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Leave of provided ID not found"
      );
    }

    return leave;
  }

  static async disapproveLeave(
    leaveId: string
  ): Promise<DisapproveLeaveResponse> {
    const leave = await prisma.leave.findUnique({
      where: { id: leaveId, rejectedAt: null, isApproved: false },
    });

    if (!leave) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Leave not found."
      );
    }

    await prisma.leave.update({
      where: { id: leaveId },
      data: {
        rejectedAt: new Date(),
      },
    });

    return { message: "Leave deleted successfully" };
  }

  static async approveLeave(leaveId: string): Promise<ApproveLeaveResponse> {
    const leave = await prisma.leave.findFirst({
      where: { id: leaveId, rejectedAt: null, isApproved: false },
    });

    if (!leave) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Leave not found."
      );
    }

    if (leave.rejectedAt || leave.isApproved) {
      throw new AppError(
        ErrorNames.FORBIDDEN,
        403,
        "You have no permissions to modify rejected and approved leave"
      );
    }

    const employmentRecord = await prisma.employmentRecord.findFirst({
      where: {
        employeeId: leave.employeeId,
        deletedAt: null,
        OR: [{ endDate: null }, { endDate: { gte: new Date(leave.endDate) } }],
      },
      select: {
        id: true,
        employmentType: {
          select: {
            workingHours: true,
          },
        },
      },
    });

    if (!employmentRecord) {
      throw new AppError(
        ErrorNames.FORBIDDEN,
        403,
        "No active employment for employee, can't assign leave"
      );
    }

    return await prisma.leave.update({
      where: { id: leaveId },
      data: { isApproved: true },
      select: {
        id: true,
        startDate: true,
        endDate: true,
        isApproved: true,
        metadata: true,
        type: true,
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  static async updateLeaveAdmin(
    leaveId: string,
    startDate: string,
    endDate: string,
    type: LeaveTypes,
    newStatus: LeaveStatuses,
    reason?: string
  ): Promise<UpdateLeaveAdminResponse> {
    const startDateFormatted = new Date(startDate);
    const endDateFormatted = new Date(endDate);
    endDateFormatted.setHours(23, 59, 59, 999);

    // 🛑 Walidacja statusu
    if (!Object.values(LeaveStatuses).includes(newStatus)) {
      throw new AppError(
        ErrorNames.BAD_REQUEST,
        409,
        "Unknown leave status provided."
      );
    }

    // 🧾 Pobranie urlopu, żeby upewnić się że istnieje
    const leave = await prisma.leave.findUnique({
      where: { id: leaveId },
    });

    if (!leave) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Leave not found."
      );
    }

    // ✅ Jeśli NIE jest DISAPPROVED, sprawdzamy kolizje i etat
    if (newStatus !== LeaveStatuses.DISAPPROVED) {
      const [existingLeaveResult, employmentRecordResult] =
        await Promise.allSettled([
          prisma.leave.findFirst({
            where: {
              employeeId: leave.employeeId,
              id: { not: leaveId }, // żeby nie wykrywało samego siebie jako konflikt
              rejectedAt: null,
              startDate: { lte: endDateFormatted },
              endDate: { gte: startDateFormatted },
            },
          }),
          prisma.employmentRecord.findFirst({
            where: {
              employeeId: leave.employeeId,
              deletedAt: null,
              OR: [{ endDate: null }, { endDate: { gte: endDateFormatted } }],
            },
            select: {
              id: true,
              employmentType: {
                select: {
                  workingHours: true,
                },
              },
            },
          }),
        ]);

      if (existingLeaveResult.status === "rejected") {
        throw new AppError(
          ErrorNames.DATABASE_ERROR,
          400,
          `Error fetching leaves: ${existingLeaveResult.reason}`
        );
      }

      if (employmentRecordResult.status === "rejected") {
        throw new AppError(
          ErrorNames.DATABASE_ERROR,
          400,
          `Error fetching employment record: ${employmentRecordResult.reason}`
        );
      }

      if (existingLeaveResult.value) {
        throw new AppError(
          ErrorNames.CONFLICT,
          409,
          "Leave already exists for this date."
        );
      }

      if (!employmentRecordResult.value) {
        throw new AppError(
          ErrorNames.FORBIDDEN,
          403,
          "No active employment for employee, can't assign leave"
        );
      }
    }

    // 📦 Przygotowanie danych do update
    let data: Prisma.LeaveUpdateInput;

    switch (newStatus) {
      case LeaveStatuses.APPROVED:
        data = {
          rejectedAt: null,
          isApproved: true,
          startDate: startDateFormatted,
          endDate: endDateFormatted,
          type,
          reason: type === LeaveTypes.BEREAVEMENT ? reason ?? null : null,
        };
        break;
      case LeaveStatuses.PENDING:
        data = {
          rejectedAt: null,
          isApproved: false,
          startDate: startDateFormatted,
          endDate: endDateFormatted,
          type,
          reason: type === LeaveTypes.BEREAVEMENT ? reason ?? null : null,
        };
        break;
      case LeaveStatuses.DISAPPROVED:
        data = {
          rejectedAt: new Date(),
          isApproved: false,
          startDate: startDateFormatted,
          endDate: endDateFormatted,
          type,
          reason: type === LeaveTypes.BEREAVEMENT ? reason ?? null : null,
        };
        break;
    }

    // ✅ Update i zwrot
    return await prisma.leave.update({
      where: { id: leaveId },
      data,
      select: {
        id: true,
        startDate: true,
        endDate: true,
        isApproved: true,
        metadata: true,
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        type: true,
        reason: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  static async getAllLeavesForMonth(
    year: number,
    month: number
  ): Promise<GetAllLeavesForMonthResponse> {
    const startOfMonth = new Date(
      `${year}-${month < 10 ? "0" + month : month}-01T00:00:00.000Z`
    );
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const leaves = await prisma.leave.findMany({
      where: {
        startDate: { lte: endOfMonth }, // zaczyna się przed lub w trakcie miesiąca
        endDate: { gte: startOfMonth }, // kończy się po lub w trakcie miesiąca
        rejectedAt: null,
        isApproved: true,
      },
      select: {
        id: true,
        startDate: true,
        endDate: true,
        isApproved: true,
        metadata: true,
        type: true,
        createdAt: true,
        updatedAt: true,
        rejectedAt: true,
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            department: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    return { leaves };
  }

  static async getEmployeeLeavesForMonth(
    employeeId: string,
    year: number,
    month: number
  ) {
    const startOfMonth = new Date(
      `${year}-${month < 10 ? "0" + month : month}-01T00:00:00.000Z`
    );
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    return await prisma.leave.findMany({
      where: {
        employeeId,
        startDate: { lte: endOfMonth }, // zaczyna się przed lub w trakcie miesiąca
        endDate: { gte: startOfMonth }, // kończy się po lub w trakcie miesiąca
        rejectedAt: null,
        isApproved: true,
      },
    });
  }

  static async getLeaveForDate(employeeId: string, date: string) {
    const startOfDay = new Date(date + "T00:00:00.000Z");
    const endOfDay = new Date(date + "T23:59:59.999Z");

    return await prisma.leave.findFirst({
      where: {
        employeeId,
        startDate: { lte: endOfDay },
        endDate: { gte: startOfDay },
        rejectedAt: null,
        isApproved: true,
      },
    });
  }
}
