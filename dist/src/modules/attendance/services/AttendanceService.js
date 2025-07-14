"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AttendanceService = void 0;
const database_1 = require("../../../config/database");
const errorHandler_1 = require("../../../errors/errorHandler");
const HolidayService_1 = require("../../holiday/services/HolidayService");
const LeaveService_1 = require("../../leave/services/LeaveService");
const SpecialWorkdayAdjustmentService_1 = require("../../workdayAdjustment/services/SpecialWorkdayAdjustmentService");
const csv_writer_1 = require("csv-writer");
const path_1 = __importDefault(require("path"));
const stream_1 = require("stream");
const pdfkit_table_1 = __importDefault(require("pdfkit-table"));
const redis_1 = require("../../../config/redis");
class AttendanceService {
    static registerAttendance(cardKey, readerId, dateTimeRead) {
        return __awaiter(this, void 0, void 0, function* () {
            const result = yield Promise.allSettled([
                database_1.prisma.card.findFirst({
                    where: { key: cardKey, deletedAt: null },
                    include: { employee: true },
                }),
                database_1.prisma.cardReader.findUnique({
                    where: { id: readerId },
                }),
            ]);
            const cardResult = result[0];
            const readerResult = result[1];
            // Sprawdzamy, czy karta istnieje i jest przypisana do pracownika
            // if (result[0].status === "fulfilled") {
            //   if (!result[0].value) {
            //     throw new AppError(
            //       ErrorNames.RESOURCE_NOT_FOUND,
            //       404,
            //       "Card not found"
            //     );
            //   }
            //   if (!result[0].value.employee) {
            //     throw new AppError(
            //       ErrorNames.BAD_REQUEST,
            //       400,
            //       "Card is not assigned to an employee"
            //     );
            //   }
            // } else {
            //   throw new AppError(
            //     ErrorNames.DATABASE_ERROR,
            //     500,
            //     `Error getting card, promise rejected: ${result[0].reason}`
            //   );
            // }
            // // Sprawdzamy, czy czytnik istnieje
            // if (result[1].status === "fulfilled") {
            //   if (!result[1].value) {
            //     throw new AppError(
            //       ErrorNames.RESOURCE_NOT_FOUND,
            //       404,
            //       "Reader not found"
            //     );
            //   }
            // } else {
            //   throw new AppError(
            //     ErrorNames.DATABASE_ERROR,
            //     500,
            //     `Error getting reader, promise rejected: ${result[1].reason}`
            //   );
            // }
            if (cardResult.status === "fulfilled") {
                if (!cardResult.value || !cardResult.value.employee) {
                    const date = Date.now();
                    yield redis_1.redisClient.set(`unregistered_card:${cardKey}:${date}`, JSON.stringify({
                        cardKey,
                        readerId,
                        timestamp: dateTimeRead,
                        reason: !cardResult.value
                            ? "CARD_NOT_FOUND"
                            : "CARD_NOT_ASSIGNED_TO_EMPLOYEE",
                    }));
                    yield redis_1.redisClient.expire(`unregistered_card:${cardKey}:${date}`, 60 * 60 * 24);
                    throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, !cardResult.value
                        ? "Card not found"
                        : "Card is not assigned to an employee");
                }
            }
            else {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 500, `Error getting card, promise rejected: ${cardResult.reason}`);
            }
            if (readerResult.status === "fulfilled") {
                if (!readerResult.value) {
                    throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Reader not found");
                }
            }
            else {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 500, `Error getting reader, promise rejected: ${readerResult.reason}`);
            }
            // Określamy, czy to wejście czy wyjście
            let action = "ENTRY"; // domyślnie zakładamy wejście
            if (readerResult.value.type === "EXIT") {
                action = "EXIT";
            }
            // Zapisujemy odczyt w bazie
            const attendance = yield database_1.prisma.attendance.create({
                data: {
                    timestamp: new Date(dateTimeRead), // Tutaj powinno być wysyłane przez czytnik o której miał miejsce odczyt, na wypadek gdyby była chwilowa przerwa łącza czy coś
                    cardId: cardResult.value.id,
                    readerId: readerResult.value.id,
                    employeeId: cardResult.value.employee.id,
                    metadata: { action }, // Dodatkowe info
                },
                select: {
                    id: true,
                    timestamp: true,
                    card: {
                        select: {
                            id: true,
                            metadata: true,
                            key: true,
                        },
                    },
                    reader: {
                        select: {
                            id: true,
                            type: true,
                            metadata: true,
                            name: true,
                        },
                    },
                    employee: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            metadata: true,
                        },
                    },
                    metadata: true,
                },
            });
            return Object.assign({}, attendance);
        });
    }
    static deleteAttendance(attendanceId) {
        return __awaiter(this, void 0, void 0, function* () {
            yield database_1.prisma.attendance.delete({
                where: { id: attendanceId },
            });
            return { message: "Attendance deleted successfully!" };
        });
    }
    static getAttendanceForEmployee(employeeId_1) {
        return __awaiter(this, arguments, void 0, function* (employeeId, limit = 100, offset = 0, _orderBy = "timestamp", sort = "desc") {
            const result = yield Promise.allSettled([
                database_1.prisma.attendance.findMany({
                    where: { employeeId },
                    select: {
                        id: true,
                        timestamp: true,
                        card: {
                            select: {
                                id: true,
                                key: true,
                                metadata: true,
                            },
                        },
                        reader: {
                            select: {
                                id: true,
                                name: true,
                                type: true,
                                metadata: true,
                            },
                        },
                        metadata: true,
                    },
                    orderBy: { [_orderBy]: sort },
                    take: limit,
                    skip: offset,
                }),
                database_1.prisma.attendance.count({
                    where: { employeeId },
                }),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching attendances, promise rejected: ${result[0].reason}`);
            }
            const attendances = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error counting attendances, promise rejected: ${result[1].reason}`);
            }
            const count = result[1].value;
            return {
                attendances,
                limit,
                offset,
                count,
            };
        });
    }
    static getMonthlyAttendanceForEmployee(employeeId_1, year_1, month_1) {
        return __awaiter(this, arguments, void 0, function* (employeeId, year, month, limit = 100, offset = 0, _orderBy = "timestamp", sort = "desc") {
            const startOfMonth = new Date(`${year}-${month < 10 ? "0" + month : month}-01T00:00:00.000Z`);
            const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);
            const result = yield Promise.allSettled([
                database_1.prisma.attendance.findMany({
                    where: {
                        employeeId,
                        AND: [
                            { timestamp: { lte: endOfMonth } },
                            { timestamp: { gte: startOfMonth } },
                        ],
                    },
                    select: {
                        id: true,
                        timestamp: true,
                        card: {
                            select: {
                                id: true,
                                key: true,
                                metadata: true,
                            },
                        },
                        reader: {
                            select: {
                                id: true,
                                name: true,
                                type: true,
                                metadata: true,
                            },
                        },
                        metadata: true,
                    },
                    orderBy: { [_orderBy]: sort },
                    take: limit,
                    skip: offset,
                }),
                database_1.prisma.attendance.count({
                    where: {
                        employeeId,
                        AND: [
                            { timestamp: { lte: endOfMonth } },
                            { timestamp: { gte: startOfMonth } },
                        ],
                    },
                }),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching attendances, promise rejected: ${result[0].reason}`);
            }
            const attendances = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error counting attendances, promise rejected: ${result[1].reason}`);
            }
            const count = result[1].value;
            return {
                attendances,
                limit,
                offset,
                count,
            };
        });
    }
    static calculateDailyNorm(employeeId, date) {
        return __awaiter(this, void 0, void 0, function* () {
            const dateString = date.toISOString().split("T")[0];
            const result = yield Promise.allSettled([
                database_1.prisma.employmentRecord.findFirst({
                    where: {
                        employeeId,
                        startDate: { lte: date },
                        OR: [{ endDate: null }, { endDate: { gte: date } }],
                    },
                    include: { employmentType: true },
                }),
                database_1.prisma.preferredWorkingHours.findFirst({
                    where: {
                        employeeId,
                        startDate: { lte: date },
                        OR: [{ endDate: null }, { endDate: { gte: date } }],
                    },
                }),
                SpecialWorkdayAdjustmentService_1.SpecialWorkdayAdjustmentService.getAdjustmentForDate(date),
                HolidayService_1.HolidayService.isHoliday(date),
                LeaveService_1.LeaveService.getLeaveForDate(employeeId, dateString),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching employment records, promise rejected: ${result[0].reason}`);
            }
            const employment = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching preferred working hours, promise rejected: ${result[1].reason}`);
            }
            const preferredHours = result[1].value;
            if (result[2].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching special day adjustments, promise rejected: ${result[2].reason}`);
            }
            const adjustment = result[2].value;
            if (result[3].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching holidays, promise rejected: ${result[3].reason}`);
            }
            const isHoliday = result[3].value;
            if (result[4].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching leaves, promise rejected: ${result[4].reason}`);
            }
            const leave = result[4].value;
            if (!employment) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "No active employment record found.");
            }
            // I Obliczenia
            let requiredMinutes = employment.employmentType.workingHours * 60;
            let adjustedStartTime = (preferredHours === null || preferredHours === void 0 ? void 0 : preferredHours.startTime) || "08:00";
            let adjustedEndTime = new Date(date);
            adjustedEndTime.setHours(parseInt(adjustedStartTime.split(":")[0]), parseInt(adjustedStartTime.split(":")[1]));
            if (adjustment) {
                if (adjustment.type === "LATE_START") {
                    adjustedStartTime = adjustment.time;
                }
                else if (adjustment.type === "EARLY_END") {
                    adjustedEndTime.setHours(parseInt(adjustment.time.split(":")[0]), parseInt(adjustment.time.split(":")[1]));
                }
            }
            if (isHoliday) {
                requiredMinutes = 0;
                adjustedEndTime.setHours(0, 0, 0, 0);
            }
            const dayOfWeek = date.getDay();
            if (dayOfWeek === 0 || dayOfWeek === 6) {
                requiredMinutes = 0;
                adjustedEndTime.setHours(0, 0, 0, 0);
            }
            const totalLeaveMinutes = leave.reduce((sum, leave) => sum + leave.hours * 60, 0);
            requiredMinutes -= totalLeaveMinutes;
            if (requiredMinutes < 0)
                requiredMinutes = 0;
            return {
                requiredMinutes: requiredMinutes % 60,
                requiredHours: Math.ceil(requiredMinutes / 60),
                adjustedStartTime,
                adjustedEndTime: adjustedEndTime.toLocaleTimeString("pl-PL"), // Format HH:MM
                isHoliday,
                isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
                totalLeaveMinutes,
            };
        });
    }
    static calculateWorkHours(employeeId, date) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            const startOfDay = new Date(date + "T00:00:00.000Z");
            const endOfDay = new Date(date + "T23:59:59.999Z");
            const result = yield Promise.allSettled([
                database_1.prisma.attendance.findMany({
                    where: {
                        employeeId,
                        timestamp: {
                            gte: startOfDay,
                            lte: endOfDay,
                        },
                    },
                    orderBy: { timestamp: "asc" },
                }),
                database_1.prisma.employmentRecord.findFirst({
                    where: {
                        employeeId,
                        startDate: { lte: endOfDay },
                        OR: [{ endDate: null }, { endDate: { gte: startOfDay } }],
                    },
                    include: { employmentType: true },
                }),
                database_1.prisma.preferredWorkingHours.findFirst({
                    where: {
                        employeeId,
                        startDate: { lte: endOfDay },
                        OR: [{ endDate: null }, { endDate: { gte: startOfDay } }],
                    },
                }),
                HolidayService_1.HolidayService.isHoliday(startOfDay),
                SpecialWorkdayAdjustmentService_1.SpecialWorkdayAdjustmentService.getAdjustmentForDate(startOfDay),
                LeaveService_1.LeaveService.getLeaveForDate(employeeId, date),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching attendance records: ${result[0].reason}`);
            }
            const attendanceRecords = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching employment record: ${result[1].reason}`);
            }
            const employment = result[1].value;
            if (result[2].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching preferred working hours: ${result[2].reason}`);
            }
            const preferredHours = result[2].value;
            if (result[3].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching holiday status: ${result[3].reason}`);
            }
            const isHoliday = result[3].value;
            if (result[4].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching workday adjustments: ${result[4].reason}`);
            }
            const adjustment = result[4].value;
            if (result[5].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching leave records: ${result[5].reason}`);
            }
            const leaves = result[5].value;
            if (!Array.isArray(attendanceRecords) || attendanceRecords.length < 2) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.FORBIDDEN, 403, "Not enough records to calculate work hours.");
            }
            if (!employment) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "No active employment record found.");
            }
            let startTime = (preferredHours === null || preferredHours === void 0 ? void 0 : preferredHours.startTime) || "08:00";
            let requiredMinutes = employment.employmentType.workingHours * 60;
            let adjustedStartTime = startTime;
            // Sprawdzenie, czy dzień jest wolny od pracy (święta)
            if (isHoliday) {
                requiredMinutes = 0;
            }
            // Sprawdzenie, czy jest to sobota
            const dayOfWeek = startOfDay.getUTCDay(); // 0 - Niedziela, 6 - Sobota
            if (dayOfWeek === 6) {
                requiredMinutes = 0; // Sobota nie liczy się do normy
            }
            // Sprawdzenie, czy dzień ma specjalne dostosowania (np. późniejszy start)
            if (adjustment) {
                if (adjustment.type === "LATE_START")
                    adjustedStartTime = adjustment.time;
                if (adjustment.type === "EARLY_END") {
                    const [h, m] = adjustment.time.split(":").map(Number);
                    requiredMinutes = h * 60 + m;
                }
            }
            // Sprawdzenie, czy pracownik ma urlop na ten dzień
            const totalLeaveMinutes = leaves.reduce((sum, leave) => sum + leave.hours * 60, 0);
            requiredMinutes -= totalLeaveMinutes;
            if (requiredMinutes < 0)
                requiredMinutes = 0;
            // Pobranie odczytów czasu pracy
            const entry = new Date(attendanceRecords[0].timestamp);
            const exit = new Date(attendanceRecords[attendanceRecords.length - 1].timestamp);
            let workMinutes = (exit.getTime() - entry.getTime()) / (1000 * 60);
            let shortBreakMinutes = 0;
            // Obsługa krótkich wyjść
            // let shortExits: any[] = [];
            // attendanceRecords.forEach((record) => {
            //   // @ts-expect-error
            //   if (record.metadata?.action === "EXIT") {
            //     shortExits.push(record);
            //   }
            // });
            // if (shortExits.length > 0) {
            //   for (let i = 0; i < shortExits.length; i++) {
            //     const shortExitIndex = attendanceRecords.findIndex(
            //       (record) => record.id === shortExits[i].id
            //     );
            //     if (
            //       shortExitIndex !== -1 &&
            //       shortExitIndex + 1 < attendanceRecords.length
            //     ) {
            //       const nextEntry = attendanceRecords[shortExitIndex + 1];
            //       if (nextEntry) {
            //         let breakDuration =
            //           (nextEntry.timestamp.getTime() -
            //             shortExits[i].timestamp.getTime()) /
            //           (1000 * 60);
            //         breakTimeUsed += breakDuration;
            //       }
            //     }
            //   }
            // }
            let firstExit = null;
            for (let i = 0; i < attendanceRecords.length - 1; i++) {
                const current = attendanceRecords[i];
                // const next = attendanceRecords[i + 1];
                // @ts-expect-error
                const action = (_a = current.metadata) === null || _a === void 0 ? void 0 : _a.action;
                // if (
                //   // @ts-expect-error
                //   current.metadata?.action === "EXIT" &&
                //   // @ts-expect-error
                //   next.metadata?.action === "ENTRY"
                // ) {
                //   const breakDuration =
                //     (next.timestamp.getTime() - current.timestamp.getTime()) / 60000;
                //   breakTimeUsed += breakDuration;
                // }
                if (action === "EXIT") {
                    if (!firstExit) {
                        firstExit = new Date(current.timestamp);
                    }
                }
                else if (action === "ENTRY") {
                    if (firstExit) {
                        const returnTime = new Date(current.timestamp);
                        const breakDuration = Math.round((returnTime.getTime() - firstExit.getTime()) / 60000);
                        if (breakDuration > 0) {
                            shortBreakMinutes += breakDuration;
                        }
                        firstExit = null;
                    }
                }
            }
            // shortBreakMinutes = breakTimeUsed;
            // let overBreakTime =
            //   breakTimeUsed - employment.employmentType.breakTimeMinutes;
            // if (overBreakTime < 0) overBreakTime = 0;
            const overBreakTime = Math.max(0, shortBreakMinutes - employment.employmentType.breakTimeMinutes);
            const totalMinutes = Math.round(workMinutes - overBreakTime);
            // let totalMinutes = workMinutes - overBreakTime;
            // Obliczenie ile brakuje do spełnienia normy
            let missingMinutes = requiredMinutes - totalMinutes;
            missingMinutes = Math.round(missingMinutes);
            let normStatus = "Norma spełniona"; // Domyślnie
            let adjustedEndTimeMessage = "";
            if (missingMinutes > 0 && entry.getDay() !== 6 && entry.getDay() !== 0) {
                normStatus = "Brakuje do normy";
                adjustedEndTimeMessage = `Brakuje ${Math.floor(missingMinutes / 60)}h ${missingMinutes % 60}m`;
            }
            else if (missingMinutes < 0 ||
                entry.getDay() === 6 ||
                entry.getDay() === 0) {
                normStatus = "Ponad normę";
                adjustedEndTimeMessage = `Ponad normę: ${Math.floor(Math.abs(missingMinutes) / 60)}h ${Math.round(Math.abs(missingMinutes) % 60)}m`;
            }
            else {
                adjustedEndTimeMessage = "Norma spełniona co do joty";
            }
            // Obliczenie przewidywanej godziny wyjścia
            let projectedExitTime = new Date(exit);
            projectedExitTime.setMinutes(projectedExitTime.getMinutes() + (missingMinutes > 0 ? missingMinutes : 0));
            // let projectedExitTimeString = projectedExitTime.toLocaleTimeString("pl-PL"); // Format HH:MM
            let projectedExitTimeString = new Intl.DateTimeFormat("pl-PL", {
                hour: "2-digit",
                minute: "2-digit",
                timeZone: "Europe/Warsaw",
            }).format(projectedExitTime);
            console.log(`Brakuje do spełnienia normy: ${missingMinutes} minut`);
            console.log(`Przewidywana godzina wyjścia: ${projectedExitTimeString}`);
            console.log(`Status normy: ${normStatus}`);
            return {
                // entry: new Date(attendanceRecords[0].timestamp).toLocaleTimeString(
                //   "pl-PL"
                // ),
                // exit: new Date(
                //   attendanceRecords[attendanceRecords.length - 1].timestamp
                // ).toLocaleTimeString("pl-PL"),
                entry: new Intl.DateTimeFormat("pl-PL", {
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Europe/Warsaw",
                }).format(new Date(attendanceRecords[0].timestamp)),
                exit: new Intl.DateTimeFormat("pl-PL", {
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Europe/Warsaw",
                }).format(new Date(attendanceRecords[attendanceRecords.length - 1].timestamp)),
                hoursWorked: Math.floor(totalMinutes / 60),
                minutesWorked: Number(Math.round(totalMinutes % 60)),
                shortBreakMinutes: Number(Math.round(overBreakTime)),
                missingMinutes,
                projectedExitTime: projectedExitTimeString,
                normStatus,
                normMessage: entry.getDay() < 6 && entry.getDay() > 0
                    ? `Etat: ${employment.employmentType.workingHours}h`
                    : "Brak normy do spełnienia",
                adjustedEndTime: adjustedEndTimeMessage,
            };
        });
    }
    static calculateMonthlyNorm(employeeId, year, month) {
        return __awaiter(this, void 0, void 0, function* () {
            const startOfMonth = new Date(`${year}-${month < 10 ? "0" + month : month}-01T00:00:00.000Z`);
            const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);
            const result = yield Promise.allSettled([
                HolidayService_1.HolidayService.getHolidaysForMonth(year, month),
                SpecialWorkdayAdjustmentService_1.SpecialWorkdayAdjustmentService.getAdjustmentsForMonth(year, month),
                LeaveService_1.LeaveService.getLeavesForMonth(employeeId, year, month),
                database_1.prisma.employmentRecord.findFirst({
                    where: {
                        employeeId,
                        startDate: { lte: endOfMonth },
                        OR: [{ endDate: null }, { endDate: { gte: startOfMonth } }],
                    },
                    include: { employmentType: true },
                }),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching holidays, promise rejected: ${result[0].reason}`);
            }
            const holidays = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching workday adjustments, promise rejected: ${result[1].reason}`);
            }
            const adjustments = result[1].value;
            if (result[2].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching leaves, promise rejected: ${result[2].reason}`);
            }
            const leaves = result[2].value;
            if (result[3].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching employment records, promise rejected: ${result[3].reason}`);
            }
            const employment = result[3].value;
            if (!employment) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "No active employment record found.");
            }
            const requiredDailyMinutes = employment.employmentType.workingHours * 60;
            let totalRequiredMinutes = 0;
            const leaveMap = new Map();
            leaves.forEach((leave) => {
                const dateKey = leave.date.toLocaleDateString("pl-PL");
                leaveMap.set(dateKey, (leaveMap.get(dateKey) || 0) + leave.hours * 60);
            });
            const adjustmentMap = new Map();
            adjustments.forEach((adjustment) => {
                const dateKey = typeof adjustment.date === "string"
                    ? adjustment.date
                    : adjustment.date.toLocaleDateString("pl-PL");
                adjustmentMap.set(dateKey, {
                    type: adjustment.type,
                    time: adjustment.time,
                });
            });
            const dayDetails = {};
            // Iterujemy po dniach miesiąca, biorąc pod uwagę wszystkie wyjątki
            for (let day = 1; day <= endOfMonth.getDate(); day++) {
                const currentDate = new Date(year, month - 1, day);
                const dateKey = currentDate.toLocaleDateString("pl-PL");
                const dayOfWeek = currentDate.getDay(); // 0 = Niedziela, 6 = Sobota
                let dailyRequiredMinutes = requiredDailyMinutes;
                let dayType = "Workday";
                // 🔹 Jeśli to **święto lub niedziela**, nie liczymy do normy.
                if (holidays.some((h) => h.date === dateKey) || dayOfWeek === 0) {
                    dayType = holidays.some((h) => h.date === dateKey)
                        ? "Holiday"
                        : "Sunday";
                    dailyRequiredMinutes = 0;
                }
                // 🔹 Jeśli to **sobota**, norma = 0h (wszystko co przepracowane to nadgodziny).
                if (dayOfWeek === 6) {
                    dayType = "Saturday";
                    dailyRequiredMinutes = 0;
                }
                // 🔹 Jeśli pracownik ma urlop, zmniejszamy wymaganą liczbę godzin.
                const leaveMinutes = leaveMap.get(dateKey) || 0;
                if (leaveMinutes > 0) {
                    dayType = "Leave";
                }
                dailyRequiredMinutes -= leaveMinutes;
                // 🔹 Sprawdzamy czy są **firmowe zmiany godzin pracy**.
                const adjustment = adjustmentMap.get(dateKey);
                let adjustmentInfo = null;
                if (adjustment) {
                    adjustmentInfo = { type: adjustment.type, time: adjustment.time };
                    if (adjustment.type === "LATE_START") {
                        const hoursLost = parseInt(adjustment.time.split(":")[0]) * 60;
                        dailyRequiredMinutes -= hoursLost;
                    }
                    else if (adjustment.type === "EARLY_END") {
                        dailyRequiredMinutes = parseInt(adjustment.time.split(":")[0]) * 60;
                    }
                }
                // 🔹 Zapewniamy, że wartość nie spadnie poniżej 0.
                dailyRequiredMinutes = Math.max(dailyRequiredMinutes, 0);
                totalRequiredMinutes += dailyRequiredMinutes;
                // 🔹 Zapisujemy szczegóły dnia
                dayDetails[dateKey] = {
                    day: day,
                    type: dayType,
                    requiredMinutes: dailyRequiredMinutes,
                    requiredHours: (dailyRequiredMinutes / 60).toFixed(2),
                    leaveMinutes: leaveMinutes,
                    adjustment: adjustmentInfo,
                };
            }
            return {
                requiredMonthlyHours: Math.floor(totalRequiredMinutes / 60),
                requiredMonthlyMinutes: totalRequiredMinutes % 60,
                days: dayDetails,
            };
        });
    }
    static generateMonthlyReport(employeeId, year, month) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            const startOfMonth = new Date(`${year}-${month < 10 ? "0" + month : month}-01T00:00:00.000Z`);
            const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);
            const isCurrentMonth = new Date().getMonth() === startOfMonth.getMonth() &&
                new Date().getFullYear() === startOfMonth.getFullYear();
            const result = yield Promise.allSettled([
                HolidayService_1.HolidayService.getHolidaysForMonth(year, month),
                LeaveService_1.LeaveService.getLeavesForMonth(employeeId, year, month),
                database_1.prisma.employmentRecord.findMany({
                    where: {
                        employeeId,
                        startDate: { lte: endOfMonth },
                        OR: [{ endDate: null }, { endDate: { gte: startOfMonth } }],
                    },
                    orderBy: {
                        startDate: "asc",
                    },
                    include: { employmentType: true },
                }),
                database_1.prisma.preferredWorkingHours.findFirst({
                    where: {
                        employeeId,
                        startDate: { lte: endOfMonth },
                        OR: [{ endDate: null }, { endDate: { gte: startOfMonth } }],
                    },
                }),
                SpecialWorkdayAdjustmentService_1.SpecialWorkdayAdjustmentService.getAdjustmentsForMonth(year, month),
                database_1.prisma.attendance.findMany({
                    where: {
                        employeeId,
                        timestamp: {
                            gte: startOfMonth,
                            lte: endOfMonth,
                        },
                    },
                    orderBy: { timestamp: "asc" },
                }),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching holidays, promise rejected: ${result[0].reason}`);
            }
            const holidays = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching leaves, promise rejected: ${result[1].reason}`);
            }
            const leaves = result[1].value;
            if (result[2].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching employment records, promise rejected: ${result[2].reason}`);
            }
            const employment = result[2].value;
            if (result[3].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching preferred working hours, promise rejected: ${result[3].reason}`);
            }
            const preferredHours = result[3].value;
            if (result[4].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching adjustments, promise rejected: ${result[4].reason}`);
            }
            const adjustments = result[4].value;
            if (result[5].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching attendances, promise rejected: ${result[5].reason}`);
            }
            const workRecords = result[5].value;
            if (employment.length < 1) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "No active employment record found.");
            }
            let reportData = [];
            let totalWorkedMinutes = 0;
            let totalRequiredMinutes = 0;
            let totalLeaveMinutes = 0;
            let totalDeficit = 0;
            let overtimeWeekdays = 0;
            let overtimeSaturdays = 0;
            let noEmploymentType = false;
            // const requiredDailyMinutes = employment.employmentType.workingHours * 60;
            // const allowedBreakTime = employment.employmentType.breakTimeMinutes;
            const leaveMap = new Map();
            leaves.forEach((leave) => {
                const dateKey = leave.date.toLocaleDateString("pl-PL");
                leaveMap.set(dateKey, (leaveMap.get(dateKey) || 0) + leave.hours * 60);
            });
            const adjustmentMap = new Map();
            adjustments.forEach((adjustment) => {
                const dateKey = adjustment.date.toLocaleDateString("pl-PL");
                adjustmentMap.set(dateKey, {
                    type: adjustment.type,
                    time: adjustment.time,
                });
            });
            const workMap = new Map();
            workRecords.forEach((record) => {
                var _a;
                const dateKey = new Date(record.timestamp).toLocaleDateString("pl-PL");
                if (!workMap.has(dateKey))
                    workMap.set(dateKey, []);
                (_a = workMap.get(dateKey)) === null || _a === void 0 ? void 0 : _a.push(record);
            });
            const startedEmploymentThisMonth = employment[0].startDate.getMonth() === startOfMonth.getMonth() &&
                employment[0].startDate.getFullYear() === startOfMonth.getFullYear();
            const notTakeFullMonthIntoAccount = startedEmploymentThisMonth &&
                startOfMonth.getDate() < employment[0].startDate.getDate();
            for (let d = notTakeFullMonthIntoAccount
                ? new Date(employment[0].startDate)
                : new Date(startOfMonth); d <=
                (isCurrentMonth
                    ? new Date(startOfMonth.getFullYear(), startOfMonth.getMonth(), new Date().getDate() - 1, 23, 59, 999)
                    : endOfMonth); d.setDate(d.getDate() + 1)) {
                const dateKey = d.toLocaleDateString("pl-PL");
                const dayOfWeek = d.getDay(); // 0 - niedziela, 6 - sobota
                const currentEmployment = employment.find((employment) => {
                    // sprawidz czy enddate jest null jesli jest null no to zwrocic to employment
                    // jesli nie jest to sprawdzic czy juz sie skonczylo wzgledem sprawdzanej daty
                    // jak sie skonczylo to powinno juz byc inne
                    // wiec trzeba sprawdzic czy start date jest mniejszy badz rowny obecnie sprawdzanej daty
                    if (employment.endDate &&
                        employment.endDate >= d &&
                        employment.startDate <= d) {
                        return employment;
                    }
                    if (employment.startDate <= d && !employment.endDate) {
                        return employment;
                    }
                });
                // let requiredMinutes = ;
                // let requiredMinutes =
                // let allowedBreakTime =
                let requiredMinutes = (currentEmployment === null || currentEmployment === void 0 ? void 0 : currentEmployment.employmentType.workingHours) * 60;
                if (!requiredMinutes) {
                    noEmploymentType = true;
                }
                let allowedBreakTime = currentEmployment === null || currentEmployment === void 0 ? void 0 : currentEmployment.employmentType.breakTimeMinutes;
                let dayType = "Workday";
                let shortBreakMinutes = 0;
                let attendanceRecords = workMap.get(dateKey) || [];
                let adjustedEndTime = attendanceRecords.length >= 2
                    ? attendanceRecords[attendanceRecords.length - 1].timestamp
                    : 0;
                // 🎯 Sprawdzamy święta i niedziele
                if (holidays.some((h) => h.date === dateKey) || dayOfWeek === 0) {
                    dayType = holidays.some((h) => h.date === dateKey)
                        ? holidays.find((holiday) => holiday.date === dateKey)
                            ? holidays.find((holiday) => holiday.date === dateKey).name
                            : "Holiday"
                        : "Sunday";
                    requiredMinutes = 0;
                }
                // 🎯 Sobota - brak normy
                if (dayOfWeek === 6) {
                    dayType = "Saturday";
                    requiredMinutes = 0;
                }
                // 🎯 Uwzględniamy urlop
                const leaveMinutes = leaveMap.get(dateKey) || 0;
                if (leaveMinutes > 0) {
                    if (leaveMinutes <
                        (currentEmployment === null || currentEmployment === void 0 ? void 0 : currentEmployment.employmentType.workingHours) * 60) {
                        dayType = "Partial Leave";
                    }
                    else {
                        dayType = "Leave";
                    }
                }
                requiredMinutes -= leaveMinutes;
                // 🎯 Uwzględniamy firmowe dostosowania godzin pracy
                const adjustment = adjustmentMap.get(dateKey);
                let adjustmentInfo = null;
                if (adjustment) {
                    adjustmentInfo = { type: adjustment.type, time: adjustment.time };
                    if (adjustment.type === "LATE_START") {
                        const hoursLost = parseInt(adjustment.time.split(":")[0]) * 60;
                        requiredMinutes -= hoursLost;
                    }
                    else if (adjustment.type === "EARLY_END") {
                        requiredMinutes = parseInt(adjustment.time.split(":")[0]) * 60;
                    }
                }
                requiredMinutes = Math.max(requiredMinutes, 0);
                totalRequiredMinutes += requiredMinutes;
                // 🎯 Pobieramy obecność
                let workedMinutes = 0;
                if (attendanceRecords.length >= 2) {
                    const start = new Date(attendanceRecords[0].timestamp);
                    const end = new Date(attendanceRecords[attendanceRecords.length - 1].timestamp);
                    // workedMinutes = (end.getTime() - start.getTime()) / 60000;
                    // adjustedEndTime = end.toLocaleTimeString().split(" ")[0];
                    // Obsługa krótkich wyjść
                    let firstExit = null;
                    // for (let i = 0; i < attendanceRecords.length - 1; i++) {
                    //   const current = attendanceRecords[i];
                    //   const next = attendanceRecords[i + 1];
                    //   if (current.metadata?.action === "EXIT" && next) {
                    //     const exitTime = new Date(current.timestamp);
                    //     const returnTime = new Date(next.timestamp);
                    //     let breakDuration =
                    //       (returnTime.getTime() - exitTime.getTime()) / 60000;
                    //     shortBreakMinutes += breakDuration;
                    //   }
                    // }
                    for (let i = 0; i < attendanceRecords.length; i++) {
                        const record = attendanceRecords[i];
                        const action = (_a = record.metadata) === null || _a === void 0 ? void 0 : _a.action;
                        if (action === "EXIT") {
                            // Jeśli nie jesteśmy w trakcie przerwy, zapamiętaj pierwszy EXIT
                            if (!firstExit) {
                                firstExit = new Date(record.timestamp);
                            }
                            // Inne EXIT-y w tej samej przerwie ignorujemy
                        }
                        else if (action === "ENTRY") {
                            if (firstExit) {
                                const returnTime = new Date(record.timestamp);
                                const breakDuration = Math.round((returnTime.getTime() - firstExit.getTime()) / 60000);
                                if (breakDuration > 0) {
                                    shortBreakMinutes += breakDuration;
                                }
                                firstExit = null; // przerwa zakończona
                            }
                            // ENTRY bez EXIT? ignorujemy
                        }
                    }
                    const totalTimeInCompany = (end.getTime() - start.getTime()) / 60000;
                    const overBreak = Math.max(0, shortBreakMinutes - allowedBreakTime);
                    workedMinutes = Math.round(totalTimeInCompany - overBreak);
                    adjustedEndTime = end;
                }
                // Cut more than 2 hours overtime on weekdays - made for request in order to avoid unpleasant situations
                // like worker doing e.g. 4 hours overtime each day and not showing up whole last week of the month
                if (isCurrentMonth && dayOfWeek !== 6) {
                    let overtime = workedMinutes - requiredMinutes;
                    if (overtime > 120 && !noEmploymentType) {
                        overtime = 120;
                        workedMinutes = requiredMinutes + 120;
                    }
                }
                totalWorkedMinutes += workedMinutes;
                let dailyDifference = workedMinutes - requiredMinutes;
                if (dailyDifference < 0) {
                    totalDeficit += dailyDifference;
                }
                else {
                    if (dayOfWeek === 6) {
                        overtimeSaturdays += dailyDifference;
                    }
                    else {
                        overtimeWeekdays += dailyDifference;
                    }
                }
                totalLeaveMinutes += leaveMinutes;
                reportData.push({
                    date: dateKey,
                    type: dayType,
                    requiredHours: Math.floor(requiredMinutes / 60),
                    requiredMinutes: requiredMinutes % 60,
                    // workedHours: (workedMinutes / 60).toFixed(2),
                    workedHours: Math.floor(workedMinutes / 60),
                    workedMinutes: workedMinutes % 60,
                    shortBreakTime: shortBreakMinutes,
                    startTime: attendanceRecords.length > 0
                        ? new Intl.DateTimeFormat("pl-PL", {
                            hour: "2-digit",
                            minute: "2-digit",
                            timeZone: "Europe/Warsaw",
                        }).format(attendanceRecords[0].timestamp)
                        : "N/A",
                    endTime: attendanceRecords.length >= 2
                        ? new Intl.DateTimeFormat("pl-PL", {
                            hour: "2-digit",
                            minute: "2-digit",
                            timeZone: "Europe/Warsaw",
                        }).format(adjustedEndTime) || "N/A"
                        : "N/A",
                    leaveHours: Math.floor(leaveMinutes / 60),
                    leaveMinutes: leaveMinutes % 60,
                });
            }
            // if (totalWorkedMinutes < totalRequiredMinutes && overtimeWeekdays > 0) {
            //   const overtimeToAddAndSubtract = overtimeWeekdays;
            //   totalWorkedMinutes += overtimeWeekdays;
            //   overtimeWeekdays -= overtimeToAddAndSubtract;
            // }
            // if (overtimeWeekdays > 0) {
            //   overtimeWeekdays = 0; // Zerujemy nadgodziny z tygodnia jako że nie są brane pod uwagę, dobrze byłoby to przenieść do jakichś ustawień dla dynamicznych zmian z poziomu dashboardu
            // }
            // if (totalWorkedMinutes < totalRequiredMinutes && overtimeSaturdays > 0) {
            //   const differenceToNorm = totalRequiredMinutes - totalWorkedMinutes;
            //   if (overtimeSaturdays > differenceToNorm) {
            //     totalWorkedMinutes += differenceToNorm;
            //     overtimeSaturdays -= differenceToNorm;
            //   } else {
            //     totalWorkedMinutes += overtimeSaturdays;
            //     overtimeSaturdays = 0;
            //   }
            // }
            // ^ Doliczało nadgodziny które już były w normie
            // if (!isCurrentMonth && totalWorkedMinutes < totalRequiredMinutes) {
            //   const overtimeToUse = Math.min(
            //     overtimeWeekdays,
            //     totalRequiredMinutes - totalWorkedMinutes
            //   );
            //   totalWorkedMinutes += overtimeToUse;
            //   overtimeWeekdays -= overtimeToUse;
            // }
            totalDeficit += overtimeSaturdays;
            // const totalWorkedMinutesWithoutSaturdays =
            //   totalWorkedMinutes - overtimeSaturdays;
            // if (totalWorkedMinutesWithoutSaturdays > totalRequiredMinutes) {
            //   totalWorkedMinutes = totalRequiredMinutes + overtimeSaturdays;
            // }
            // if (totalWorkedMinutes < totalRequiredMinutes && overtimeSaturdays > 0) {
            //   const overtimeToUse = Math.min(
            //     overtimeSaturdays,
            //     totalRequiredMinutes - totalWorkedMinutes
            //   );
            //   totalWorkedMinutes += overtimeToUse;
            //   overtimeSaturdays -= overtimeToUse;
            // }
            if (!isCurrentMonth) {
                overtimeWeekdays = 0; // Zerujemy nadgodziny z tygodnia jako że nie są brane pod uwagę, dobrze byłoby to przenieść do jakichś ustawień dla dynamicznych zmian z poziomu dashboardu
            }
            // if (totalWorkedMinutes < totalRequiredMinutes) {
            //   overtimeSaturdays = 0; // Zerujemy nadgodziny w soboty jeśli nie spełniona norma
            // }
            if (!isCurrentMonth && totalWorkedMinutes < totalRequiredMinutes) {
                const maxWeekdayOvertimeToUse = Math.min(overtimeWeekdays, totalRequiredMinutes - totalWorkedMinutes);
                totalWorkedMinutes += maxWeekdayOvertimeToUse;
                overtimeWeekdays -= maxWeekdayOvertimeToUse;
                const maxSaturdayOvertimeToUse = Math.min(overtimeSaturdays, totalRequiredMinutes - totalWorkedMinutes);
                totalWorkedMinutes += maxSaturdayOvertimeToUse;
                overtimeSaturdays -= maxSaturdayOvertimeToUse;
            }
            const totalOvertimeMinutes = overtimeWeekdays + overtimeSaturdays;
            const missingNorm = Math.max(totalRequiredMinutes - totalWorkedMinutes, 0); // TODO: Send fix to server and check it
            console.log("CZAS WYMAGFANY TOTAL: ", totalRequiredMinutes);
            console.log("CZAS PRZEPRACOWNY TOTAL: ", totalWorkedMinutes);
            return {
                reportData,
                totalWorkedHours: Math.floor(totalWorkedMinutes / 60),
                totalWorkedMinutes: Math.round(totalWorkedMinutes % 60),
                requiredMonthlyHours: Math.floor(totalRequiredMinutes / 60),
                requiredMonthlyMinutes: Math.round(totalRequiredMinutes % 60),
                totalDeficitHours: Math.trunc((totalRequiredMinutes - totalWorkedMinutes) / 60),
                totalDeficitMinutes: Math.trunc((totalRequiredMinutes - totalWorkedMinutes) % 60),
                overtimeWeekdaysHours: Math.floor(overtimeWeekdays / 60),
                overtimeWeekdaysMinutes: Math.round(overtimeWeekdays % 60),
                overtimeSaturdaysHours: Math.floor(overtimeSaturdays / 60),
                overtimeSaturdaysMinutes: Math.round(overtimeSaturdays % 60),
                finalOvertimeHours: Math.floor(totalOvertimeMinutes / 60),
                finalOvertimeMinutes: Math.round(totalOvertimeMinutes % 60),
                // missingNormHours: Math.floor(totalDeficit / 60),
                // missingNormMinutes: Math.round(totalDeficit % 60),
                missingNormHours: Math.floor(missingNorm / 60),
                missingNormMinutes: Math.round(missingNorm % 60),
                totalLeaveHours: Math.floor(totalLeaveMinutes / 60),
                totalLeaveMinutes: Math.round(totalLeaveMinutes % 60),
            };
        });
    }
    static generateCSVReport(employeeId, year, month) {
        return __awaiter(this, void 0, void 0, function* () {
            const report = yield this.generateMonthlyReport(employeeId, year, month);
            const csvWriter = (0, csv_writer_1.createObjectCsvStringifier)({
                header: [
                    { id: "date", title: "Data" },
                    { id: "startTime", title: "Rozpoczęcie pracy" },
                    { id: "endTime", title: "Zakończenie pracy" },
                    { id: "requiredHours", title: "Wymagana liczba godzin" },
                    { id: "workedHours", title: "Przepracowane godziny" },
                    { id: "shortBreakMinutes", title: "Przerwy (minuty)" },
                    { id: "shouldStart", title: "Preferowana godzina rozpoczęcia pracy" },
                ],
            });
            const csvContent = csvWriter.getHeaderString() +
                csvWriter.stringifyRecords(report.reportData);
            const stream = new stream_1.PassThrough();
            stream.end(csvContent);
            // await fs.promises.writeFile(csvPath, csvContent, "utf8"); // Używamy `fs.promises.writeFile`
            return {
                fileName: `monthly_report_${employeeId}_${year}_${month}.csv`,
                stream,
            };
        });
    }
    static generatePDFReport(employeeId, year, month) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a, _b, _c;
            const startOfMonth = new Date(`${year}-${month < 10 ? "0" + month : month}-01T00:00:00.000Z`);
            // const startOfMonth = new Date(`${year}-${month}-01T00:00:00.000Z`);
            const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);
            const report = yield this.generateMonthlyReport(employeeId, year, month);
            const employee = yield database_1.prisma.employee.findUnique({
                where: { id: employeeId },
                include: {
                    preferredWorkingHours: {
                        where: {
                            startDate: { lte: endOfMonth },
                            OR: [{ endDate: null }, { endDate: { gte: startOfMonth } }],
                        },
                    },
                    employmentRecords: {
                        where: {
                            startDate: { lte: endOfMonth },
                            OR: [{ endDate: null }, { endDate: { gte: startOfMonth } }],
                        },
                        include: { employmentType: true },
                    },
                },
            });
            if (!employee) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Employee not found.");
            }
            const doc = new pdfkit_table_1.default({ margin: 30 });
            const stream = new stream_1.PassThrough();
            doc.pipe(stream);
            doc.registerFont("OpenSans", path_1.default.join(__dirname, "../../../assets/fonts/Roboto-Regular.ttf"));
            doc.font("OpenSans");
            // **Nagłówek**
            doc.fontSize(18).text(`Miesięczny raport czasu pracy`, { align: "center" });
            doc.moveDown();
            doc
                .fontSize(12)
                .text(`Pracownik: ${employee.firstName} ${employee.lastName}`);
            doc.text(`Wymiar etatu: ${((_a = employee.employmentRecords[0]) === null || _a === void 0 ? void 0 : _a.employmentType.name) +
                " - " +
                ((_b = employee.employmentRecords[0]) === null || _b === void 0 ? void 0 : _b.employmentType.name) || "Brak"}`);
            doc.text(`Preferowana godzina rozpoczęcia: ${((_c = employee.preferredWorkingHours) === null || _c === void 0 ? void 0 : _c[0].startTime) || "08:00"}`);
            doc.moveDown();
            // **Tabela**
            // const tableTop = 150;
            // const columnSpacing = 60;
            // const col1 = 50,
            //   col2 = col1 + 90,
            //   col3 = col2 + 90,
            //   col4 = col3 + 90,
            //   col5 = col4 + 100,
            //   col6 = col5 + 100;
            // doc.fontSize(10).text("Data", col1, tableTop);
            // doc.text("Start", col2, tableTop);
            // doc.text("Koniec", col3, tableTop);
            // doc.text("Wymagane", col4, tableTop);
            // doc.text("Przepracowane", col5, tableTop);
            // doc.text("Przerwy (min)", col6, tableTop);
            // doc.moveDown();
            // report.reportData.forEach((row, i) => {
            //   const y = tableTop + 20 + i * 20;
            //   doc.text(row.date, col1, y);
            //   doc.text(row.startTime, col2, y);
            //   doc.text(row.endTime, col3, y);
            //   doc.text(row.requiredHours, col4, y);
            //   doc.text(row.workedHours, col5, y);
            //   doc.text(row.shortBreakTime, col6, y);
            // });
            // doc.end();
            yield doc.table({
                headers: [
                    "Data",
                    "Start",
                    "Koniec",
                    "Wymagane",
                    "Przepracowane",
                    "Przerwy (min)",
                ],
                rows: report.reportData.map((row) => [
                    row.date,
                    row.startTime,
                    row.endTime,
                    row.requiredHours + "h " + row.requiredMinutes + "min",
                    row.workedHours + "h " + row.workedMinutes + "min",
                    row.shortBreakTime.toString(),
                ]),
            }, {
                prepareHeader: () => doc.font("OpenSans").fontSize(10),
                prepareRow: () => doc.font("OpenSans").fontSize(9),
                columnsSize: [80, 80, 80, 100, 100, 100], // szerokości kolumn
                padding: [5, 5, 5, 5],
                columnSpacing: 5,
                divider: {
                    header: { disabled: false, width: 1, opacity: 1 },
                    horizontal: { disabled: false, width: 0.5, opacity: 0.5 },
                },
            });
            doc.end();
            return {
                fileName: `monthly_report_${employeeId}_${year}_${month}.pdf`,
                stream,
            };
        });
    }
    static getUnregisteredCardReads() {
        return __awaiter(this, void 0, void 0, function* () {
            const keys = yield redis_1.redisClient.keys("unregistered_card:*");
            console.log("keys:", keys);
            if (!keys.length)
                return [];
            const values = yield redis_1.redisClient.mget(keys);
            const parsed = values
                .map((val) => {
                try {
                    return val ? JSON.parse(val) : null;
                }
                catch (_a) {
                    return null;
                }
            })
                .filter(Boolean);
            parsed.sort((a, b) => b.timestamp - a.timestamp);
            return parsed;
        });
    }
    static getAttendanceForDate(date) {
        return __awaiter(this, void 0, void 0, function* () {
            const utcStart = new Date(date + "T00:00:00.000Z");
            const StartDate = new Date(utcStart.getTime() - 12 * 60 * 60 * 1000);
            const EndDate = new Date(utcStart.getTime() + 38 * 60 * 60 * 1000 - 1);
            const result = yield Promise.allSettled([
                database_1.prisma.attendance.findMany({
                    where: {
                        timestamp: {
                            gte: StartDate,
                            lte: EndDate,
                        },
                    },
                    select: {
                        id: true,
                        timestamp: true,
                        card: {
                            select: {
                                id: true,
                                key: true,
                                metadata: true,
                            },
                        },
                        employee: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                            },
                        },
                        reader: {
                            select: {
                                id: true,
                                name: true,
                                type: true,
                                metadata: true,
                            },
                        },
                        metadata: true,
                    },
                }),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching attendances, promise rejected: ${result[0].reason}`);
            }
            const attendances = result[0].value;
            return {
                attendances,
            };
        });
    }
}
exports.AttendanceService = AttendanceService;
