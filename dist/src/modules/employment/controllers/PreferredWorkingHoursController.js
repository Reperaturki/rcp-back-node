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
exports.PreferredWorkingHoursController = void 0;
const PreferredWorkingHoursService_1 = require("../services/PreferredWorkingHoursService");
const employment_1 = require("../../../types/schemas/employment");
class PreferredWorkingHoursController {
    static setPreferredWorkingHours(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = employment_1.SetPreferredWorkingHoursSchema.parse(req.body);
                const result = yield PreferredWorkingHoursService_1.PreferredWorkingHoursService.setPreferredWorkingHours(validatedData.employeeId, validatedData.startTime, new Date(validatedData.startDate), validatedData.endDate ? new Date(validatedData.endDate) : undefined);
                res.status(201).json(result);
            }
            catch (error) {
                next(error);
            }
        });
    }
    static getPreferredWorkingHours(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = employment_1.GetPreferredWorkingHoursSchema.parse(req.params);
                const result = yield PreferredWorkingHoursService_1.PreferredWorkingHoursService.getPreferredWorkingHours(validatedData.employeeId);
                res.status(200).json(result);
            }
            catch (error) {
                next(error);
            }
        });
    }
}
exports.PreferredWorkingHoursController = PreferredWorkingHoursController;
