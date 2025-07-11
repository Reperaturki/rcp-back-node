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
exports.StatisticsController = void 0;
const StatisticsService_1 = require("../services/StatisticsService");
class StatisticsController {
    static getSummary(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const stats = yield StatisticsService_1.StatisticsService.summary();
                res.status(200).json(stats);
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static getAttendanceChartData(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const chartData = yield StatisticsService_1.StatisticsService.attendanceChartData();
                res.status(200).json(chartData);
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
}
exports.StatisticsController = StatisticsController;
