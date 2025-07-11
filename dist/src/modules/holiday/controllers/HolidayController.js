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
exports.HolidayController = void 0;
const HolidayService_1 = require("../services/HolidayService");
const holiday_1 = require("../../../types/schemas/holiday");
class HolidayController {
    static addHoliday(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = holiday_1.AddHolidaySchema.parse(req.body);
                const holiday = yield HolidayService_1.HolidayService.addHoliday(validatedData.name, validatedData.date, validatedData.isFixed);
                res.status(201).json(holiday);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static getHolidays(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = holiday_1.GetHolidaysSchema.parse(req.params);
                const holidays = yield HolidayService_1.HolidayService.getHolidaysForYear(validatedData.year);
                res.status(200).json(holidays);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static deleteHoliday(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = holiday_1.DeleteHolidaySchema.parse(req.params);
                const result = yield HolidayService_1.HolidayService.deleteHoliday(validatedData.id);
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
exports.HolidayController = HolidayController;
