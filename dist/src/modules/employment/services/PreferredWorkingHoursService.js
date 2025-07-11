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
exports.PreferredWorkingHoursService = void 0;
const database_1 = require("../../../config/database");
class PreferredWorkingHoursService {
    static setPreferredWorkingHours(employeeId, startTime, startDate, endDate) {
        return __awaiter(this, void 0, void 0, function* () {
            // Sprawdzamy, czy istnieje aktywny wpis i go zamykamy
            const activeRecord = yield database_1.prisma.preferredWorkingHours.findFirst({
                where: {
                    employeeId,
                    endDate: null,
                },
            });
            if (activeRecord) {
                yield database_1.prisma.preferredWorkingHours.update({
                    where: { id: activeRecord.id },
                    data: { endDate: new Date(startDate.getTime() - 86400000) }, // Dzień przed nowym startDate
                });
            }
            return database_1.prisma.preferredWorkingHours.create({
                data: {
                    employeeId,
                    startTime,
                    startDate,
                    endDate: endDate || undefined,
                },
                select: {
                    id: true,
                    startTime: true,
                    startDate: true,
                    endDate: true,
                    metadata: true,
                    employee: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            metadata: true,
                        },
                    },
                    createdAt: true,
                    updatedAt: true,
                },
            });
        });
    }
    static getPreferredWorkingHours(employeeId) {
        return __awaiter(this, void 0, void 0, function* () {
            return database_1.prisma.preferredWorkingHours.findFirst({
                where: { employeeId },
                orderBy: { startDate: "desc" },
                select: {
                    id: true,
                    startTime: true,
                    startDate: true,
                    endDate: true,
                    metadata: true,
                    employee: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            metadata: true,
                        },
                    },
                    createdAt: true,
                    updatedAt: true,
                },
            });
        });
    }
}
exports.PreferredWorkingHoursService = PreferredWorkingHoursService;
