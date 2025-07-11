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
exports.EmploymentService = void 0;
const database_1 = require("../../../config/database");
const errorHandler_1 = require("../../../errors/errorHandler");
class EmploymentService {
    static createEmploymentType(name, workingHours, breakTimeMinutes) {
        return __awaiter(this, void 0, void 0, function* () {
            return database_1.prisma.employmentType.create({
                data: { name, workingHours, breakTimeMinutes },
                select: {
                    id: true,
                    name: true,
                    workingHours: true,
                    breakTimeMinutes: true,
                    metadata: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
        });
    }
    static deleteEmploymentType(employmentId) {
        return __awaiter(this, void 0, void 0, function* () {
            const employment = yield database_1.prisma.employmentType.findUnique({
                where: { id: employmentId },
            });
            if (!employment) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Employment type not found");
            }
            // Pobierz powiązane rekordy EmploymentRecord wraz z Employee
            const relatedRecords = yield database_1.prisma.employmentRecord.findMany({
                where: {
                    employmentTypeId: employmentId,
                },
                include: {
                    employee: true,
                },
            });
            // Sprawdź, czy któryś employee ma deleted != null
            const hasActiveEmployee = relatedRecords.some((record) => { var _a; return ((_a = record.employee) === null || _a === void 0 ? void 0 : _a.deletedAt) === null; });
            if (hasActiveEmployee) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.CONFLICT, 400, "Cannot delete employment type because there is at least one employee using this type.");
            }
            else {
                // Jeśli nie ma employee.deleted != null → usuń EmploymentRecord-y
                yield database_1.prisma.employmentRecord.deleteMany({
                    where: {
                        employmentTypeId: employmentId,
                    },
                });
            }
            yield database_1.prisma.employmentType.delete({ where: { id: employmentId } });
            return {
                message: "Employment type deleted successfully.",
            };
        });
    }
    static getEmploymentTypes() {
        return __awaiter(this, arguments, void 0, function* (limit = 100, offset = 0, _orderBy = "createdAt", sort = "desc") {
            const result = yield Promise.allSettled([
                database_1.prisma.employmentType.findMany({
                    where: { deletedAt: null },
                    select: {
                        id: true,
                        name: true,
                        workingHours: true,
                        breakTimeMinutes: true,
                        metadata: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                    orderBy: { [_orderBy]: sort },
                    take: limit,
                    skip: offset,
                }),
                database_1.prisma.employmentType.count({
                    where: { deletedAt: null },
                }),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching employment types, promise rejected: ${result[0].reason}`);
            }
            const employmentTypes = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error counting employment types, promise rejected: ${result[1].reason}`);
            }
            const count = result[1].value;
            return {
                employmentTypes,
                offset,
                limit,
                count,
            };
        });
    }
    static getEmploymentTypeById(id) {
        return __awaiter(this, void 0, void 0, function* () {
            const employmentType = yield database_1.prisma.employmentType.findUnique({
                where: { id, deletedAt: null },
                select: {
                    id: true,
                    name: true,
                    workingHours: true,
                    breakTimeMinutes: true,
                    metadata: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            if (!employmentType) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Employment type of provided ID not found");
            }
            return employmentType;
        });
    }
    static assignEmploymentToEmployee(employeeId, employmentTypeId, startDate, endDate) {
        return __awaiter(this, void 0, void 0, function* () {
            // Sprawdzenie, czy pracownik ma już aktywny etat (czyli taki, który nie ma endDate)
            const activeEmployment = yield database_1.prisma.employmentRecord.findFirst({
                where: {
                    employeeId,
                    endDate: null, // Szukamy obecnego aktywnego etatu
                },
            });
            if (activeEmployment) {
                // Jeśli istnieje aktywny etat, ustawiamy jego endDate na dzień przed nowym etatem
                yield database_1.prisma.employmentRecord.update({
                    where: { id: activeEmployment.id },
                    data: { endDate: new Date(startDate.getTime() - 86400000) }, // dzień przed nowym startDate
                });
            }
            // Tworzymy nowy etat dla pracownika
            const employment = yield database_1.prisma.employmentRecord.create({
                data: {
                    employeeId,
                    employmentTypeId,
                    startDate,
                    endDate: endDate || null, // Jeśli nie podano endDate, zostawiamy jako null (bezterminowo)
                },
                select: {
                    id: true,
                    employmentType: {
                        select: {
                            id: true,
                            name: true,
                            workingHours: true,
                            breakTimeMinutes: true,
                            metadata: true,
                            createdAt: true,
                            updatedAt: true,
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
                    startDate: true,
                    endDate: true,
                    metadata: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            return employment;
        });
    }
    static unassignEmployment(employeeId, employmentId) {
        return __awaiter(this, void 0, void 0, function* () {
            const record = yield database_1.prisma.employmentRecord.findFirst({
                where: { employeeId, employmentTypeId: employmentId },
            });
            if (!record) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Employment type with ID X is not assigned to employee with ID Y.");
            }
            yield database_1.prisma.employmentRecord.delete({ where: { id: record.id } });
            return {
                message: `Employment type (ID ${employmentId}) successfully unassigned from employee (ID ${employeeId})`,
            };
        });
    }
    static getEmployeeEmployment(employeeId) {
        return __awaiter(this, void 0, void 0, function* () {
            return yield database_1.prisma.employmentRecord.findFirst({
                where: { employeeId },
                // include: { employmentType: true },
                orderBy: { startDate: "desc" },
                select: {
                    id: true,
                    employmentType: {
                        select: {
                            id: true,
                            name: true,
                            workingHours: true,
                            breakTimeMinutes: true,
                            metadata: true,
                            createdAt: true,
                            updatedAt: true,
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
                    startDate: true,
                    endDate: true,
                    metadata: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
        });
    }
}
exports.EmploymentService = EmploymentService;
