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
exports.CardController = void 0;
const CardService_1 = require("../services/CardService");
const card_1 = require("../../../types/schemas/card");
class CardController {
    static getAll(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = card_1.GetAllCardsSchema.parse(req.query);
                const result = yield CardService_1.CardService.getAll(validatedData.limit, validatedData.offset, validatedData.orderBy, validatedData.sort);
                res.status(200).json(result);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static getCardById(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = card_1.GetCardByIdSchema.parse(req.params);
                const result = yield CardService_1.CardService.getById(validatedData.cardId);
                res.status(200).json(result);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static assignCard(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                // const { employeeId, cardKey } = req.body;
                const validatedData = card_1.AssignCardSchema.parse(req.body);
                const result = yield CardService_1.CardService.assignCard(validatedData.employeeId, validatedData.cardKey);
                res.status(201).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static getEmployeeCards(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = card_1.GetEmployeeCardsSchema.parse(Object.assign(Object.assign({}, req.params), req.query));
                const result = yield CardService_1.CardService.getEmployeeCards(validatedData.employeeId, validatedData.limit, validatedData.offset, validatedData.orderBy, validatedData.sort);
                res.status(200).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static deleteCard(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = card_1.DeleteCardSchema.parse(req.params);
                const result = yield CardService_1.CardService.deleteCard(validatedData.cardId);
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
exports.CardController = CardController;
