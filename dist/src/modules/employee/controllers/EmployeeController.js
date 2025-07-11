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
exports.EmployeeController = void 0;
const EmployeeService_1 = require("../services/EmployeeService");
const employee_1 = require("../../../types/schemas/employee");
class EmployeeController {
    static getAll(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = employee_1.GetAllEmployeesSchema.parse(req.query);
                const employees = yield EmployeeService_1.EmployeeService.getAll(validatedData.limit, validatedData.offset, validatedData.orderBy, validatedData.sort);
                res.status(200).json(employees);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static getOne(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = employee_1.GetOneEmployeeSchema.parse(req.params);
                const employee = yield EmployeeService_1.EmployeeService.getOne(validatedData.id);
                res.status(200).json(employee);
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
                const validatedData = employee_1.CreateEmployeeSchema.parse(req.body);
                // const { firstName, lastName } = req.body;
                const employee = yield EmployeeService_1.EmployeeService.create(validatedData.firstName, validatedData.lastName, validatedData.middleName);
                res.status(201).json(employee);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static update(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = employee_1.UpdateEmployeeSchema.parse(Object.assign(Object.assign({}, req.params), req.body));
                const employee = yield EmployeeService_1.EmployeeService.update(validatedData.employeeId, validatedData.firstName, validatedData.lastName, validatedData.middleName);
                res.status(200).json(employee);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static delete(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = employee_1.DeleteEmployeeSchema.parse(req.params);
                const result = yield EmployeeService_1.EmployeeService.delete(validatedData.id);
                res.status(204).send();
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
}
exports.EmployeeController = EmployeeController;
