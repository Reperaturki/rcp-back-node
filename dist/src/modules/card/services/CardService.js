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
exports.CardService = void 0;
const database_1 = require("../../../config/database");
const errorHandler_1 = require("../../../errors/errorHandler");
class CardService {
    static getAll() {
        return __awaiter(this, arguments, void 0, function* (limit = 100, offset = 0, _orderBy = "createdAt", sort = "desc") {
            // return await
            const result = yield Promise.allSettled([
                database_1.prisma.card.findMany({
                    where: { deletedAt: null },
                    select: {
                        id: true,
                        key: true,
                        employee: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                            },
                        },
                        metadata: true,
                        createdAt: true,
                        updatedAt: true,
                    },
                    orderBy: { [_orderBy]: sort },
                    take: limit,
                    skip: offset,
                }),
                database_1.prisma.card.count({ where: { deletedAt: null } }),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching cards, promise rejected: ${result[0].reason}`);
            }
            const cards = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error counting cards, promise rejected: ${result[1].reason}`);
            }
            const count = result[1].value;
            return {
                cards,
                offset,
                limit,
                count,
            };
        });
    }
    static getById(id) {
        return __awaiter(this, void 0, void 0, function* () {
            const card = yield database_1.prisma.card.findUnique({
                where: { id, deletedAt: null },
                select: {
                    id: true,
                    key: true,
                    employee: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                        },
                    },
                    metadata: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            if (!card) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Card not found");
            }
            return card;
        });
    }
    static assignCard(employeeId, cardKey) {
        return __awaiter(this, void 0, void 0, function* () {
            const result = yield Promise.allSettled([
                database_1.prisma.card.findFirst({
                    where: { key: cardKey, deletedAt: null },
                }),
                yield database_1.prisma.employee.findUnique({
                    where: { id: employeeId },
                }),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching card, promise rejecte: ${result[0].reason}`);
            }
            const existingCard = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching employee, promise rejected: ${result[1].reason}`);
            }
            const employee = result[1].value;
            if (existingCard) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.CONFLICT, 409, "Card key already exists");
            }
            if (!employee) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Employee not found");
            }
            // Przypisujemy kartę do pracownika
            const card = yield database_1.prisma.card.create({
                data: {
                    key: cardKey,
                    employeeId: employee.id,
                },
                select: {
                    id: true,
                    key: true,
                    employeeId: true,
                    metadata: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            return Object.assign({}, card);
        });
    }
    static getEmployeeCards(employeeId_1) {
        return __awaiter(this, arguments, void 0, function* (employeeId, limit = 100, offset = 0, _orderBy = "createdAt", sort = "desc") {
            // Pobieramy karty przypisane do pracownika
            const result = yield Promise.allSettled([
                database_1.prisma.card.findMany({
                    where: { employeeId, deletedAt: null },
                    select: {
                        id: true,
                        key: true,
                        createdAt: true,
                    },
                    orderBy: { [_orderBy]: sort },
                    take: limit,
                    skip: offset,
                }),
                database_1.prisma.card.count({
                    where: { employeeId, deletedAt: null },
                }),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching employee cards, promise rejected: ${result[0].reason}`);
            }
            const cards = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error counting employee cards, promise rejected: ${result[1].reason}`);
            }
            const count = result[1].value;
            return {
                cards,
                limit,
                offset,
                count,
            };
        });
    }
    static deleteCard(cardId) {
        return __awaiter(this, void 0, void 0, function* () {
            // Sprawdzamy, czy karta istnieje
            const card = yield database_1.prisma.card.findUnique({
                where: { id: cardId, deletedAt: null },
            });
            if (!card) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Card not found");
            }
            // Usuwamy kartę
            // await prisma.card.delete({ where: { id: cardId } });
            yield database_1.prisma.card.update({
                where: { id: cardId },
                data: {
                    deletedAt: new Date(),
                },
            });
            return { message: "Card deleted successfully" };
        });
    }
}
exports.CardService = CardService;
