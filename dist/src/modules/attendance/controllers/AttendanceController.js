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
exports.AttendanceController = void 0;
const AttendanceService_1 = require("../services/AttendanceService");
const attendance_1 = require("../../../types/schemas/attendance");
class AttendanceController {
    static registerAttendance(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = attendance_1.RegisterAttendanceSchema.parse(req.body);
                const result = yield AttendanceService_1.AttendanceService.registerAttendance(validatedData.cardKey, validatedData.readerId, validatedData.dateTimeRead);
                res.status(201).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static deleteAttendance(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = attendance_1.DeleteAttendanceSchema.parse(req.params);
                const result = yield AttendanceService_1.AttendanceService.deleteAttendance(validatedData.attendanceId);
                res.status(201).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static getAttendance(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = attendance_1.GetAttendanceSchema.parse(Object.assign({}, req.params), Object.assign({}, req.query));
                const result = yield AttendanceService_1.AttendanceService.getAttendanceForEmployee(validatedData.employeeId, validatedData.limit, validatedData.offset, validatedData.orderBy, validatedData.sort);
                res.status(200).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static getMonthlyAttendanceForEmployee(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = attendance_1.GetMonthlyAttendanceForEmployeeSchema.parse(Object.assign(Object.assign({}, req.params), req.query));
                const result = yield AttendanceService_1.AttendanceService.getMonthlyAttendanceForEmployee(validatedData.employeeId, parseInt(validatedData.year), parseInt(validatedData.month), validatedData.limit, validatedData.offset, validatedData.orderBy, validatedData.sort);
                res.status(200).json(result);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static getWorkHours(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = attendance_1.CalculateWorkHoursSchema.parse(req.params);
                const result = yield AttendanceService_1.AttendanceService.calculateWorkHours(validatedData.employeeId, validatedData.date);
                res.status(200).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static calculateDailyNorm(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = attendance_1.CalculateDaliyNormSchema.parse(req.params);
                const date = new Date(validatedData.date);
                const result = yield AttendanceService_1.AttendanceService.calculateDailyNorm(validatedData.employeeId, date);
                res.status(200).json(result);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static getMonthlyNorm(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = attendance_1.GetMonthlyNormSchema.parse(req.params);
                const result = yield AttendanceService_1.AttendanceService.calculateMonthlyNorm(validatedData.employeeId, parseInt(validatedData.year), parseInt(validatedData.month));
                res.status(200).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static generateMonthlyReport(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = attendance_1.GenerateMonthlyReportSchema.parse(req.params);
                const summary = yield AttendanceService_1.AttendanceService.generateMonthlyReport(validatedData.employeeId, parseInt(validatedData.year), parseInt(validatedData.month));
                res.status(200).json(summary);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static downloadMonthlyCsvReport(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = attendance_1.GenerateMonthlyReportSchema.parse(req.params);
                const { fileName, stream } = yield AttendanceService_1.AttendanceService.generateCSVReport(validatedData.employeeId, parseInt(validatedData.year), parseInt(validatedData.month));
                res.setHeader("Content-Type", "text/csv; charset=utf-8");
                res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
                stream.pipe(res);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static downloadMonthlyPdfReport(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = attendance_1.GenerateMonthlyReportSchema.parse(req.params);
                const { fileName, stream } = yield AttendanceService_1.AttendanceService.generatePDFReport(validatedData.employeeId, parseInt(validatedData.year), parseInt(validatedData.month));
                res.setHeader("Content-Type", "text/pdf; charset=utf-8");
                res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
                stream.pipe(res);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static getUnregisteredCardReads(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const reads = yield AttendanceService_1.AttendanceService.getUnregisteredCardReads();
                res.status(200).json(reads);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static getAttendanceForDate(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validateData = attendance_1.GetAttendanceForDateSchema.parse(req.query);
                const attendances = yield AttendanceService_1.AttendanceService.getAttendanceForDate(validateData.date);
                res.status(200).json(attendances);
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
}
exports.AttendanceController = AttendanceController;
