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
exports.CardReaderService = void 0;
const database_1 = require("../../../config/database");
const errorHandler_1 = require("../../../errors/errorHandler");
class CardReaderService {
    static createReader(name, type) {
        return __awaiter(this, void 0, void 0, function* () {
            // Sprawdzamy, czy czytnik o takiej nazwie już istnieje
            const existingReader = yield database_1.prisma.cardReader.findFirst({
                where: { name, deletedAt: null },
            });
            if (existingReader) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.CONFLICT, 409, "Card reader with this name already exists");
            }
            // Tworzymy nowy czytnik
            const reader = yield database_1.prisma.cardReader.create({
                data: { name, type },
            });
            return Object.assign({}, reader);
        });
    }
    static getAllReaders() {
        return __awaiter(this, arguments, void 0, function* (limit = 100, offset = 0, _orderBy = "createdAt", sort = "desc") {
            const result = yield Promise.allSettled([
                database_1.prisma.cardReader.findMany({
                    where: {
                        deletedAt: null,
                    },
                    select: {
                        id: true,
                        name: true,
                        type: true,
                        metadata: true,
                        createdAt: true,
                    },
                    orderBy: { [_orderBy]: sort },
                    skip: offset,
                    take: limit,
                }),
                database_1.prisma.cardReader.count({
                    where: { deletedAt: null },
                }),
            ]);
            if (result[0].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error fetching card readers, promise rejected: ${result[0].reason}`);
            }
            const readers = result[0].value;
            if (result[1].status === "rejected") {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.DATABASE_ERROR, 400, `Error counting card readers, promise rejected: ${result[1].reason}`);
            }
            const count = result[1].value;
            return {
                readers,
                limit,
                offset,
                count,
            };
            // Pobieramy listę wszystkich czytników
        });
    }
    static getReader(readerId) {
        return __awaiter(this, void 0, void 0, function* () {
            const reader = yield database_1.prisma.cardReader.findUnique({
                where: { id: readerId, deletedAt: null },
                select: {
                    id: true,
                    name: true,
                    type: true,
                    metadata: true,
                    createdAt: true,
                },
            });
            if (!reader) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Card reader not found");
            }
            return reader;
        });
    }
    static deleteReader(readerId) {
        return __awaiter(this, void 0, void 0, function* () {
            // Sprawdzamy, czy czytnik istnieje
            const reader = yield database_1.prisma.cardReader.findUnique({
                where: { id: readerId, deletedAt: null },
            });
            if (!reader) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Card reader not found");
            }
            // Usuwamy czytnik
            // await prisma.cardReader.delete({ where: { id: readerId } });
            yield database_1.prisma.cardReader.update({
                where: { id: readerId },
                data: {
                    deletedAt: new Date(),
                },
            });
            return { message: "Card reader deleted successfully" };
        });
    }
    static updateReader(readerId, name, type) {
        return __awaiter(this, void 0, void 0, function* () {
            // Sprawdzamy, czy czytnik o takiej nazwie już istnieje
            const existingReader = yield database_1.prisma.cardReader.findFirst({
                where: { name, deletedAt: null, NOT: { id: readerId } },
            });
            if (existingReader) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.CONFLICT, 409, "Card reader with this name already exists");
            }
            // Updatujemy czytnik
            const reader = yield database_1.prisma.cardReader.update({
                where: { id: readerId },
                data: {
                    name: name,
                    type: type,
                },
            });
            return Object.assign({}, reader);
        });
    }
}
exports.CardReaderService = CardReaderService;
