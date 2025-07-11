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
exports.EmployeeService = void 0;
const database_1 = require("../../../config/database");
const errorHandler_1 = require("../../../errors/errorHandler");
const errorHandler_2 = require("../../../errors/errorHandler");
class EmployeeService {
    static getAll() {
        return __awaiter(this, arguments, void 0, function* (limit = 100, offset = 0, _orderBy = "lastName", sort = "asc") {
            const result = yield Promise.allSettled([
                database_1.prisma.employee.findMany({
                    where: { deletedAt: null },
                    select: {
                        id: true,
                        firstName: true,
                        middleName: true,
                        lastName: true,
                        metadata: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                    skip: offset,
                    take: limit,
                    orderBy: { [_orderBy]: sort },
                }),
                database_1.prisma.employee.count({ where: { deletedAt: null } }),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.DATABASE_ERROR, 400, `Error fetching employees, promise rejected: ${result[0].reason}`);
            }
            const employees = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.DATABASE_ERROR, 400, `Error counting employees, promise rejected: ${result[1].reason}`);
            }
            const count = result[1].value;
            return {
                employees,
                limit,
                offset,
                count,
            };
        });
    }
    static getOne(id) {
        return __awaiter(this, void 0, void 0, function* () {
            const dateGte = new Date();
            dateGte.setHours(0, 0, 0, 0);
            dateGte.setMonth(dateGte.getMonth() - 3);
            const employee = yield database_1.prisma.employee.findUnique({
                where: { id, deletedAt: null },
                select: {
                    id: true,
                    firstName: true,
                    middleName: true,
                    lastName: true,
                    metadata: true,
                    createdAt: true,
                    updatedAt: true,
                    cards: {
                        where: {
                            deletedAt: null,
                        },
                        select: {
                            id: true,
                            key: true,
                            metadata: true,
                        },
                    },
                    leaves: {
                        where: {
                            deletedAt: null,
                            date: { gte: dateGte },
                        },
                        select: {
                            id: true,
                            date: true,
                            hours: true,
                            metadata: true,
                        },
                    },
                    employmentRecords: {
                        where: {
                            deletedAt: null,
                        },
                        select: {
                            id: true,
                            startDate: true,
                            endDate: true,
                            metadata: true,
                            employmentType: {
                                select: {
                                    id: true,
                                    name: true,
                                    workingHours: true,
                                    metadata: true,
                                },
                            },
                        },
                        orderBy: {
                            createdAt: "desc",
                        },
                        take: 5,
                    },
                    preferredWorkingHours: {
                        where: {
                            deletedAt: null,
                        },
                        select: {
                            id: true,
                            startDate: true,
                            endDate: true,
                            startTime: true,
                            metadata: true,
                        },
                        orderBy: {
                            createdAt: "desc",
                        },
                        take: 5,
                    },
                },
            });
            if (!employee) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.RESOURCE_NOT_FOUND, 404, "Employee not found");
            }
            return Object.assign({}, employee);
        });
    }
    static create(firstName, lastName, middleName) {
        return __awaiter(this, void 0, void 0, function* () {
            return database_1.prisma.employee.create({
                data: {
                    firstName,
                    lastName,
                    middleName,
                },
                select: {
                    id: true,
                    firstName: true,
                    middleName: true,
                    lastName: true,
                    metadata: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
        });
    }
    static update(id, firstName, lastName, middleName) {
        return __awaiter(this, void 0, void 0, function* () {
            const employee = yield database_1.prisma.employee.findUnique({
                where: { id, deletedAt: null },
                select: {
                    id: true,
                    firstName: true,
                    middleName: true,
                    lastName: true,
                    metadata: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            if (!employee) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.RESOURCE_NOT_FOUND, 404, "Employee of provided ID not found");
            }
            return yield database_1.prisma.employee.update({
                where: { id },
                data: {
                    firstName,
                    lastName,
                    middleName,
                },
                select: {
                    id: true,
                    firstName: true,
                    middleName: true,
                    lastName: true,
                    metadata: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
        });
    }
    static delete(id) {
        return __awaiter(this, void 0, void 0, function* () {
            const employee = yield database_1.prisma.employee.findUnique({
                where: { id, deletedAt: null },
            });
            if (!employee) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.RESOURCE_NOT_FOUND, 404, "Employee not found");
            }
            // await prisma.employee.delete({ where: { id } });
            yield database_1.prisma.employee.update({
                where: { id },
                data: {
                    deletedAt: new Date(),
                },
            });
            yield database_1.prisma.card.updateMany({
                where: { employeeId: id },
                data: {
                    deletedAt: new Date(),
                },
            });
            return { message: "Employee deleted successfully" };
        });
    }
}
exports.EmployeeService = EmployeeService;
