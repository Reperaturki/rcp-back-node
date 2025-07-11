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
Object.defineProperty(exports, "__esModule", { value: true });
exports.LeaveService = void 0;
const database_1 = require("../../../config/database");
const errorHandler_1 = require("../../../errors/errorHandler");
class LeaveService {
    // 🟢 Dodawanie nowego urlopu
    static addLeave(employeeId, date, hours) {
        return __awaiter(this, void 0, void 0, function* () {
            const result = yield Promise.allSettled([
                database_1.prisma.leave.findFirst({
                    where: { employeeId, date: new Date(date), deletedAt: null },
                }),
                database_1.prisma.employmentRecord.findFirst({
                    where: {
                        employeeId,
                        deletedAt: null,
                        OR: [{ endDate: null }, { endDate: { gte: new Date(date) } }],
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
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching leaves, promise rejected: ${result[0].reason}`);
            }
            const existingLeave = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching employment record, promise rejected: ${result[1].reason}`);
            }
            const employmentRecord = result[1].value;
            if (existingLeave) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.CONFLICT, 409, "Leave already exists for this date.");
            }
            if (!employmentRecord) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.FORBIDDEN, 403, "No active employment for employee, can't assign leave");
            }
            if (hours > employmentRecord.employmentType.workingHours) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.FORBIDDEN, 403, "Cannot assign more leave hours than daily work hours for employee");
            }
            return yield database_1.prisma.leave.create({
                data: {
                    employeeId,
                    date: new Date(date),
                    hours,
                },
                select: {
                    id: true,
                    date: true,
                    hours: true,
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
                },
            });
        });
    }
    // 🟢 Pobieranie urlopów pracownika w danym zakresie dat
    static getLeaves(employeeId, startDate, endDate) {
        return __awaiter(this, void 0, void 0, function* () {
            return yield database_1.prisma.leave.findMany({
                where: {
                    employeeId,
                    date: {
                        gte: new Date(startDate),
                        lte: new Date(endDate),
                    },
                    deletedAt: null,
                },
                orderBy: { date: "asc" },
                select: {
                    id: true,
                    date: true,
                    hours: true,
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
                },
            });
        });
    }
    static getById(leaveId) {
        return __awaiter(this, void 0, void 0, function* () {
            const leave = yield database_1.prisma.leave.findUnique({
                where: { id: leaveId, deletedAt: null },
                select: {
                    id: true,
                    date: true,
                    hours: true,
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
                },
            });
            if (!leave) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Leave of provided ID not found");
            }
            return leave;
        });
    }
    // 🟢 Usuwanie urlopu
    static removeLeave(leaveId) {
        return __awaiter(this, void 0, void 0, function* () {
            const leave = yield database_1.prisma.leave.findUnique({
                where: { id: leaveId, deletedAt: null },
            });
            if (!leave) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Leave not found.");
            }
            yield database_1.prisma.leave.update({
                where: { id: leaveId },
                data: {
                    deletedAt: new Date(),
                },
            });
            return { message: "Leave deleted successfully" };
        });
    }
    // 🟢 Aktualizacja (np. zmiana godzin urlopu)
    static updateLeave(leaveId, hours) {
        return __awaiter(this, void 0, void 0, function* () {
            const leave = yield database_1.prisma.leave.findUnique({
                where: { id: leaveId, deletedAt: null },
            });
            if (!leave) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Leave not found.");
            }
            const employmentRecord = yield database_1.prisma.employmentRecord.findFirst({
                where: {
                    employeeId: leave.employeeId,
                    deletedAt: null,
                    OR: [{ endDate: null }, { endDate: { gte: new Date(leave.date) } }],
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
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.FORBIDDEN, 403, "No active employment for employee, can't assign leave");
            }
            if (hours > employmentRecord.employmentType.workingHours) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.FORBIDDEN, 403, "Cannot assign more leave hours than daily work hours for employee");
            }
            return yield database_1.prisma.leave.update({
                where: { id: leaveId },
                data: { hours },
                select: {
                    id: true,
                    date: true,
                    hours: true,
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
                },
            });
        });
    }
    // 🟢 Sprawdzenie pozostałych dni urlopu
    static getRemainingLeave(employeeId) {
        return __awaiter(this, void 0, void 0, function* () {
            const usedLeave = yield database_1.prisma.leave.aggregate({
                _sum: { hours: true },
                where: { employeeId, deletedAt: null },
            });
            // to do przerobienia bo kazdy pracownik ma to jednak inaczej
            const totalLeaveDays = 26 * 8; // Przykładowo 26 dni rocznie * 8h
            return {
                usedHours: usedLeave._sum.hours || 0,
                remainingHours: totalLeaveDays - (usedLeave._sum.hours || 0),
            };
        });
    }
    static getLeavesForMonth(employeeId, year, month) {
        return __awaiter(this, void 0, void 0, function* () {
            const startOfMonth = new Date(`${year}-${month < 10 ? "0" + month : month}-01T00:00:00.000Z`);
            const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);
            return yield database_1.prisma.leave.findMany({
                where: {
                    employeeId,
                    date: {
                        gte: startOfMonth,
                        lte: endOfMonth,
                    },
                    deletedAt: null,
                },
            });
        });
    }
    static getLeaveForDate(employeeId, date) {
        return __awaiter(this, void 0, void 0, function* () {
            const startOfDay = new Date(date + "T00:00:00.000Z");
            const endOfDay = new Date(date + "T23:59:59.999Z");
            return yield database_1.prisma.leave.findMany({
                where: {
                    employeeId,
                    date: {
                        gte: startOfDay,
                        lte: endOfDay,
                    },
                    deletedAt: null,
                },
            });
        });
    }
}
exports.LeaveService = LeaveService;
