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
exports.LeaveController = void 0;
const LeaveService_1 = require("../services/LeaveService");
const leave_1 = require("../../../types/schemas/leave");
class LeaveController {
    static addLeave(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                // Probably should also validate if the hours of leave are not greater than employment type hours
                const validatedData = leave_1.AddLeaveSchema.parse(req.body);
                const result = yield LeaveService_1.LeaveService.addLeave(validatedData.employeeId, validatedData.date, validatedData.hours);
                res.status(201).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static getLeaves(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = leave_1.GetLeavesForEmployeeSchema.parse(req.query);
                const result = yield LeaveService_1.LeaveService.getLeaves(validatedData.employeeId, validatedData.startDate, validatedData.endDate);
                res.status(200).json(result);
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
                const validatedData = leave_1.GetLeaveByIdSchema.parse(req.params);
                const result = yield LeaveService_1.LeaveService.getById(validatedData.leaveId);
                res.status(200).json(result);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static removeLeave(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = leave_1.RemoveLeaveSchema.parse(req.params);
                const result = yield LeaveService_1.LeaveService.removeLeave(validatedData.leaveId);
                res.status(200).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static updateLeave(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                // Probably should also validate if the hours of leave are not greater than employment type hours
                const validatedData = leave_1.UpdateLeaveSchema.parse(Object.assign(Object.assign({}, req.params), req.body));
                const result = yield LeaveService_1.LeaveService.updateLeave(validatedData.leaveId, validatedData.hours);
                res.status(200).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static getRemainingLeave(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = leave_1.GetRemainingLeaveForEmployeeSchema.parse(req.params);
                const result = yield LeaveService_1.LeaveService.getRemainingLeave(validatedData.employeeId);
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
exports.LeaveController = LeaveController;
