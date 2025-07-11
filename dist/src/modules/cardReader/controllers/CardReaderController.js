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
exports.CardReaderController = void 0;
const CardReaderService_1 = require("../services/CardReaderService");
const cardReader_1 = require("../../../types/schemas/cardReader");
class CardReaderController {
    static createReader(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = cardReader_1.CreateCardReaderSchema.parse(req.body);
                const result = yield CardReaderService_1.CardReaderService.createReader(validatedData.name, validatedData.type);
                res.status(201).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static getAllReaders(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = cardReader_1.GetAllReadersSchema.parse(req.query);
                const result = yield CardReaderService_1.CardReaderService.getAllReaders(validatedData.limit, validatedData.offset, validatedData.orderBy, validatedData.sort);
                res.status(200).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static getReaderById(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = cardReader_1.GetCardReaderByIdSchema.parse(req.params);
                const result = yield CardReaderService_1.CardReaderService.getReader(validatedData.readerId);
                res.status(200).json(result);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static deleteReader(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = cardReader_1.DeleteCardReaderSchema.parse(req.params);
                const result = yield CardReaderService_1.CardReaderService.deleteReader(validatedData.readerId);
                res.status(200).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static updateReader(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const readerData = Object.assign(Object.assign({}, req.body), { readerId: req.params.readerId || undefined });
                const validatedData = cardReader_1.UpdateCardReaderSchema.parse(readerData);
                const result = yield CardReaderService_1.CardReaderService.updateReader(validatedData.readerId, validatedData.name, validatedData.type);
                res.status(200).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
}
exports.CardReaderController = CardReaderController;
