import { Request, Response, NextFunction } from 'express';
import { AttendanceService } from '../services/AttendanceService';
import {
    RegisterAttendanceSchema,
    DeleteAttendanceSchema,
    GetAttendanceSchema,
    CalculateWorkHoursSchema,
    CalculateDaliyNormSchema,
    GetMonthlyNormSchema,
    GetMonthlyAttendanceForEmployeeSchema,
    GenerateMonthlyReportSchema,
    GetAttendanceForDateSchema,
    GenerateMonthlyAttendanceListSchema,
    GenerateMonthlyReportForEveryoneSchema,
    GenerateMonthlyAttendanceListForEveryoneSchema,
    GenerateMonthlySummarySchema,
} from '../../../types/schemas/attendance';
import { date } from 'zod';

export class AttendanceController {
    static async registerAttendance(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = RegisterAttendanceSchema.parse(req.body);

            const result = await AttendanceService.registerAttendance(
                validatedData.cardKey,
                validatedData.readerId,
                validatedData.dateTimeRead,
            );
            res.status(201).json(result);
            return;
        } catch (error) {
            next(error);
            return;
        }
    }

    static async deleteAttendance(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = DeleteAttendanceSchema.parse(req.params);

            const result = await AttendanceService.deleteAttendance(validatedData.attendanceId);
            res.status(200).json(result);
            return;
        } catch (error) {
            next(error);
            return;
        }
    }

    static async getAttendance(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = GetAttendanceSchema.parse({ ...req.params }, { ...req.query });

            const result = await AttendanceService.getAttendanceForEmployee(
                validatedData.employeeId,
                validatedData.limit,
                validatedData.offset,
                validatedData.orderBy,
                validatedData.sort,
            );

            res.status(200).json(result);
            return;
        } catch (error) {
            next(error);
            return;
        }
    }

    static async getMonthlyAttendanceForEmployee(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = GetMonthlyAttendanceForEmployeeSchema.parse({
                ...req.params,
                ...req.query,
            });

            const result = await AttendanceService.getMonthlyAttendanceForEmployee(
                validatedData.employeeId,
                parseInt(validatedData.year),
                parseInt(validatedData.month),
                validatedData.limit,
                validatedData.offset,
                validatedData.orderBy,
                validatedData.sort,
            );

            res.status(200).json(result);
            return;
        } catch (e) {
            next(e);
            return;
        }
    }

    static async getWorkHours(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = CalculateWorkHoursSchema.parse(req.params);

            const result = await AttendanceService.calculateWorkHours(
                validatedData.employeeId,
                validatedData.date,
            );
            res.status(200).json(result);
            return;
        } catch (error) {
            next(error);
            return;
        }
    }

    static async calculateDailyNorm(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = CalculateDaliyNormSchema.parse(req.params);

            const date = new Date(validatedData.date);

            const result = await AttendanceService.calculateDailyNorm(
                validatedData.employeeId,
                date,
            );

            res.status(200).json(result);
            return;
        } catch (e) {
            next(e);
            return;
        }
    }

    static async getMonthlyNorm(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = GetMonthlyNormSchema.parse(req.params);

            const result = await AttendanceService.calculateMonthlyNorm(
                validatedData.employeeId,
                parseInt(validatedData.year),
                parseInt(validatedData.month),
            );
            res.status(200).json(result);
            return;
        } catch (error) {
            next(error);
            return;
        }
    }

    static async generateMonthlyReport(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = GenerateMonthlyReportSchema.parse(req.params);

            const summary = await AttendanceService.generateMonthlyReport(
                validatedData.employeeId,
                parseInt(validatedData.year),
                parseInt(validatedData.month),
            );

            res.status(200).json(summary);
            return;
        } catch (error) {
            next(error);
            return;
        }
    }

    static async downloadMonthlyReportCSV(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = GenerateMonthlyReportSchema.parse(req.params);

            const { fileName, stream } = await AttendanceService.generateCSVReport(
                validatedData.employeeId,
                parseInt(validatedData.year),
                parseInt(validatedData.month),
            );

            res.setHeader('Content-Type', 'text/csv; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

            stream.pipe(res);
            return;
        } catch (error) {
            next(error);
            return;
        }
    }

    static async downloadMonthlyReportPDF(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = GenerateMonthlyReportSchema.parse(req.params);

            const { fileName, stream } = await AttendanceService.generatePDFReport(
                validatedData.employeeId,
                parseInt(validatedData.year),
                parseInt(validatedData.month),
            );

            res.setHeader('Content-Type', 'text/pdf; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

            stream.pipe(res);
            return;
        } catch (error) {
            next(error);
            return;
        }
    }

    static async downloadMonthlyReportForEveryonePDF(
        req: Request,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const validatedData = GenerateMonthlyReportForEveryoneSchema.parse(req.params);

            const { fileName, stream } = await AttendanceService.generatePDFReportForEveryone(
                parseInt(validatedData.year),
                parseInt(validatedData.month),
            );

            res.setHeader('Content-Type', 'text/pdf; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

            stream.pipe(res);
            return;
        } catch (error) {
            next(error);
            return;
        }
    }

    static async downloadMonthlyAttendanceListPDF(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = GenerateMonthlyAttendanceListSchema.parse(req.params);

            const { fileName, stream } = await AttendanceService.generateMonthlyAttendanceListPDF(
                validatedData.employeeId,
                parseInt(validatedData.year),
                parseInt(validatedData.month),
            );

            res.setHeader('Content-Type', 'text/pdf; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

            stream.pipe(res);
            return;
        } catch (e) {
            next(e);
            return;
        }
    }

    static async downloadMonthlyAttendanceListForEveryonePDF(
        req: Request,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const validatedData = GenerateMonthlyAttendanceListForEveryoneSchema.parse(req.params);

            const { fileName, stream } =
                await AttendanceService.generateMonthlyAttendanceListForEveryonePDF(
                    parseInt(validatedData.year),
                    parseInt(validatedData.month),
                );

            res.setHeader('Content-Type', 'text/pdf; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

            stream.pipe(res);
            return;
        } catch (e) {
            next(e);
            return;
        }
    }

    static async getUnregisteredCardReads(req: Request, res: Response, next: NextFunction) {
        try {
            const reads = await AttendanceService.getUnregisteredCardReads();

            res.status(200).json(reads);
            return;
        } catch (e) {
            next(e);
            return;
        }
    }

    static async getAttendanceForDate(req: Request, res: Response, next: NextFunction) {
        try {
            const validateData = GetAttendanceForDateSchema.parse(req.query);

            const attendances = await AttendanceService.getAttendanceForDate(validateData.date);

            res.status(200).json(attendances);
        } catch (e) {
            next(e);
            return;
        }
    }

    static async downloadMonthlySummaryJSON(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = GenerateMonthlySummarySchema.parse(req.params);

            const { fileName, stream } = await AttendanceService.generateMonthlySummaryJSON(
                validatedData.employeeId,
                parseInt(validatedData.year),
                parseInt(validatedData.month),
            );

            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

            stream.pipe(res);
            return;
        } catch (e) {
            next(e);
            return;
        }
    }

    static async downloadMonthlySummaryForEveryoneJSON(
        req: Request,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const validatedData = GenerateMonthlyReportForEveryoneSchema.parse(req.params);

            const { fileName, stream } =
                await AttendanceService.generateMonthlySummaryForEveryoneJSON(
                    parseInt(validatedData.year),
                    parseInt(validatedData.month),
                );

            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

            stream.pipe(res);
            return;
        } catch (e) {
            next(e);
            return;
        }
    }
}
