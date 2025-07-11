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
exports.EmploymentController = void 0;
const EmploymentService_1 = require("../services/EmploymentService");
const employment_1 = require("../../../types/schemas/employment");
class EmploymentController {
    static createEmploymentType(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = employment_1.CreateEmploymentTypeSchema.parse(req.body);
                const employmentType = yield EmploymentService_1.EmploymentService.createEmploymentType(validatedData.name, validatedData.workingHours, validatedData.breakTimeMinutes);
                res.status(201).json(employmentType);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static deleteEmploymentType(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = employment_1.DeleteEmploymentTypeSchema.parse(req.params);
                const result = yield EmploymentService_1.EmploymentService.deleteEmploymentType(validatedData.employmentId);
                res.status(200).json(result);
                return;
            }
            catch (error) {
                next(error);
            }
        });
    }
    static getEmploymentTypes(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = employment_1.GetAllEmploymentTypesSchema.parse(req.query);
                const employmentTypes = yield EmploymentService_1.EmploymentService.getEmploymentTypes(validatedData.limit, validatedData.offset, validatedData.orderBy, validatedData.sort);
                res.status(200).json(employmentTypes);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static getEmploymentTypeById(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = employment_1.GetEmploymentTypeByIdSchema.parse(req.params);
                const employmentType = yield EmploymentService_1.EmploymentService.getEmploymentTypeById(validatedData.employmentTypeId);
                res.status(200).json(employmentType);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static assignEmployment(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = employment_1.AssignEmploymentSchema.parse(req.body);
                const employmentRecord = yield EmploymentService_1.EmploymentService.assignEmploymentToEmployee(validatedData.employeeId, validatedData.employmentTypeId, new Date(validatedData.startDate), validatedData.endDate ? new Date(validatedData.endDate) : undefined);
                res.status(201).json(employmentRecord);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static unassignEmployment(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = employment_1.UnassignEmploymentSchema.parse(req.params);
                const employmentRecord = yield EmploymentService_1.EmploymentService.unassignEmployment(validatedData.employeeId, validatedData.employmentTypeId);
                res.status(201).json(employmentRecord);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static getEmployeeEmployment(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = employment_1.GetEmployeeEmploymentSchema.parse(req.params);
                const employment = yield EmploymentService_1.EmploymentService.getEmployeeEmployment(validatedData.employeeId);
                res.status(200).json(employment);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
}
exports.EmploymentController = EmploymentController;
