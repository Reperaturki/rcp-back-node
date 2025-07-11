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
exports.WorkdayAdjustmentController = void 0;
const SpecialWorkdayAdjustmentService_1 = require("../services/SpecialWorkdayAdjustmentService");
const workdayAdjustment_1 = require("../../../types/schemas/workdayAdjustment");
class WorkdayAdjustmentController {
    static getAll(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = workdayAdjustment_1.GetAllAdjustmentsSchema.parse(req.query);
                const adjustments = yield SpecialWorkdayAdjustmentService_1.SpecialWorkdayAdjustmentService.getAll(validatedData.limit, validatedData.offset, validatedData.orderBy, validatedData.sort);
                res.status(200).json(adjustments);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static getByMonth(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = workdayAdjustment_1.GetAdjustmentsByMonthSchema.parse(req.params);
                const adjustments = yield SpecialWorkdayAdjustmentService_1.SpecialWorkdayAdjustmentService.getAdjustmentsForMonth(validatedData.year, validatedData.month);
                res.status(200).json(adjustments);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static getById(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = workdayAdjustment_1.GetAdjustmentByIdSchema.parse(req.params);
                const adjustment = yield SpecialWorkdayAdjustmentService_1.SpecialWorkdayAdjustmentService.getById(validatedData.adjustmentId);
                res.status(200).json(adjustment);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static create(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = workdayAdjustment_1.CreateAdjustmentSchema.parse(req.body);
                const adjustment = yield SpecialWorkdayAdjustmentService_1.SpecialWorkdayAdjustmentService.createAdjustment(validatedData.date, validatedData.type, validatedData.time, validatedData.reason);
                res.status(201).json(adjustment);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static delete(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = workdayAdjustment_1.DeleteAdjustmentSchema.parse(req.params);
                const result = yield SpecialWorkdayAdjustmentService_1.SpecialWorkdayAdjustmentService.deleteAdjustment(validatedData.id);
                res.status(204).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
}
exports.WorkdayAdjustmentController = WorkdayAdjustmentController;
