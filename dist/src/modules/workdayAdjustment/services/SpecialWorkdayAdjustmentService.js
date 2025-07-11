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
exports.SpecialWorkdayAdjustmentService = void 0;
const database_1 = require("../../../config/database");
const errorHandler_1 = require("../../../errors/errorHandler");
class SpecialWorkdayAdjustmentService {
    static getAdjustmentForDate(date) {
        return __awaiter(this, void 0, void 0, function* () {
            return database_1.prisma.specialWorkdayAdjustment.findFirst({
                where: { date, deletedAt: null },
            });
        });
    }
    static addSpecialWorkday(date, type, time, reason) {
        return __awaiter(this, void 0, void 0, function* () {
            return database_1.prisma.specialWorkdayAdjustment.create({
                data: { date, type, time, reason },
            });
        });
    }
    static getAll() {
        return __awaiter(this, arguments, void 0, function* (limit = 100, offset = 0, _orderBy = "createdAt", sort = "desc") {
            const result = yield Promise.allSettled([
                database_1.prisma.specialWorkdayAdjustment.findMany({
                    where: { deletedAt: null },
                    select: {
                        id: true,
                        date: true,
                        time: true,
                        type: true,
                        reason: true,
                        metadata: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                    take: limit,
                    skip: offset,
                    orderBy: { [_orderBy]: sort },
                }),
                database_1.prisma.specialWorkdayAdjustment.count({ where: { deletedAt: null } }),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching adjustments, promise rejected: ${result[0].reason}`);
            }
            const adjustments = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error counting adjustments, promise rejected: ${result[1].reason}`);
            }
            const count = result[1].value;
            return {
                adjustments,
                limit,
                offset,
                count,
            };
        });
    }
    static getById(adjustmentId) {
        return __awaiter(this, void 0, void 0, function* () {
            const result = yield database_1.prisma.specialWorkdayAdjustment.findUnique({
                where: {
                    id: adjustmentId,
                    deletedAt: null,
                },
                select: {
                    id: true,
                    date: true,
                    time: true,
                    type: true,
                    reason: true,
                    metadata: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            if (!result) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Workday adjustment of privided ID not found");
            }
            return result;
        });
    }
    static getAdjustmentsForMonth(year, month) {
        return __awaiter(this, void 0, void 0, function* () {
            const startDate = new Date(year, month - 1, 1);
            const endDate = new Date(year, month, 0, 23, 59, 59, 999);
            return yield database_1.prisma.specialWorkdayAdjustment.findMany({
                where: {
                    date: {
                        gte: startDate,
                        lte: endDate,
                    },
                    deletedAt: null,
                },
                orderBy: { date: "asc" },
                select: {
                    id: true,
                    date: true,
                    time: true,
                    type: true,
                    reason: true,
                    metadata: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
        });
    }
    static createAdjustment(date, type, time, reason) {
        return __awaiter(this, void 0, void 0, function* () {
            return yield database_1.prisma.specialWorkdayAdjustment.create({
                data: {
                    date: new Date(date),
                    type,
                    time,
                    reason,
                },
                select: {
                    id: true,
                    date: true,
                    time: true,
                    type: true,
                    reason: true,
                    metadata: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
        });
    }
    static deleteAdjustment(id) {
        return __awaiter(this, void 0, void 0, function* () {
            const result = yield database_1.prisma.specialWorkdayAdjustment.findUnique({
                where: { id, deletedAt: null },
            });
            if (!result) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Cannot remove resource that doesn't exist");
            }
            yield database_1.prisma.specialWorkdayAdjustment.update({
                where: { id },
                data: {
                    deletedAt: new Date(),
                },
            });
            return { message: "Special workday adjustment deleted successfully" };
        });
    }
}
exports.SpecialWorkdayAdjustmentService = SpecialWorkdayAdjustmentService;
