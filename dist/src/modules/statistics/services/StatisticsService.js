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
exports.StatisticsService = void 0;
const database_1 = require("../../../config/database");
const errorHandler_1 = require("../../../errors/errorHandler");
const date_fns_1 = require("date-fns");
class StatisticsService {
    static summary() {
        return __awaiter(this, void 0, void 0, function* () {
            const result = yield Promise.allSettled([
                database_1.prisma.employee.count({
                    where: { deletedAt: null },
                }),
                database_1.prisma.attendance.count({ where: { deletedAt: null } }),
                database_1.prisma.card.count({
                    where: { employeeId: { not: undefined }, deletedAt: null },
                }),
                database_1.prisma.attendance
                    .findMany({
                    select: { timestamp: true },
                    distinct: ["timestamp"],
                })
                    .then((entries) => {
                    const uniqueDates = new Set(entries.map((e) => e.timestamp.toISOString().split("T")[0]));
                    return uniqueDates.size;
                }),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error counting employees, promise rejected: ${result[0].reason}`);
            }
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error counting attendances, promise rejected: ${result[1].reason}`);
            }
            if (result[2].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error counting cards, promise rejected: ${result[2].reason}`);
            }
            if (result[3].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching attendances, promise rejected: ${result[3].reason}`);
            }
            const employeeCount = result[0].value;
            const attendanceCount = result[1].value;
            const activeCardsCount = result[2].value;
            const daysWithAttendance = result[3].value;
            return {
                employeeCount,
                attendanceCount,
                activeCardsCount,
                daysWithAttendance,
            };
        });
    }
    static attendanceChartData() {
        return __awaiter(this, void 0, void 0, function* () {
            const today = new Date();
            const fromDate = (0, date_fns_1.subDays)(today, 6); // ostatnie 7 dni (w tym dzisiaj)
            const raw = yield database_1.prisma.attendance.groupBy({
                by: ["timestamp"],
                where: {
                    timestamp: {
                        gte: new Date(fromDate.setHours(0, 0, 0, 0)),
                        lte: new Date(today.setHours(23, 59, 59, 999)),
                    },
                    deletedAt: null,
                },
                _count: true,
            });
            const dateMap = new Map();
            // Zainicjuj wszystkie dni od 6 dni temu do dziś
            for (let i = 6; i >= 0; i--) {
                const date = (0, date_fns_1.format)((0, date_fns_1.subDays)(new Date(), i), "yyyy-MM-dd");
                dateMap.set(date, 0);
            }
            // Uzupełnij dane
            for (const item of raw) {
                const date = (0, date_fns_1.format)(item.timestamp, "yyyy-MM-dd");
                dateMap.set(date, (dateMap.get(date) || 0) + item._count);
            }
            return {
                labels: Array.from(dateMap.keys()),
                data: Array.from(dateMap.values()),
            };
        });
    }
}
exports.StatisticsService = StatisticsService;
