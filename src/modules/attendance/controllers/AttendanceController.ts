import { Request, Response, NextFunction } from 'express';
import { AttendanceService } from '../services/AttendanceService';
import { BulkAttendanceService } from '../services/BulkAttendanceService';
import { AppError, ErrorNames } from '../../../errors/errorHandler';
import {
    BulkAttendanceSchema,
    AttendanceRangeSchema,
    RegisterAttendanceSchema,
    DeleteAttendanceSchema,
    GetAttendanceSchema,
    CalculateWorkHoursSchema,
    CalculateDaliyNormSchema,
    GetMonthlyNormSchema,
    GetMonthlyAttendanceForEmployeeSchema,
    MonthlyReportParamsSchema,
    GetAttendanceForDateSchema,
    MonthlyAttendanceListParamsSchema,
    MonthlyReportForEveryoneParamsSchema,
    MonthlyAttendanceListForEveryoneParamsSchema,
    MonthlySummaryParamsSchema,
    MonthlySummaryForEveryoneParamsSchema,
} from '../../../types/schemas/attendance';

export class AttendanceController {
    static async emptyDays(req: Request, res: Response, next: NextFunction) {
        try {
            const range = AttendanceRangeSchema.parse(req.query);
            res.json(await BulkAttendanceService.emptyDays(range));
        } catch (error) {
            next(error);
        }
    }

    static async bulkFill(req: Request, res: Response, next: NextFunction) {
        try {
            const user = req.user as { id: string } | undefined;
            if (!user?.id) throw new AppError(ErrorNames.FORBIDDEN, 403, 'Wymagane logowanie');
            const data = BulkAttendanceSchema.parse(req.body);
            res.json(await BulkAttendanceService.fill(data, user.id));
        } catch (error) {
            next(error);
        }
    }

    static async registerAttendance(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = RegisterAttendanceSchema.parse(req.body);
            if (!req.user && req.headers['x-reader-id'] !== validatedData.readerId) {
                throw new AppError(ErrorNames.FORBIDDEN, 403, 'Reader ID mismatch');
            }

            const result = await AttendanceService.registerAttendance(
                validatedData.cardKey,
                validatedData.readerId,
                validatedData.dateTimeRead,
                req.user && !req.headers['x-reader-id'] ? 'manual' : 'reader',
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
            const validatedData = GetAttendanceSchema.parse({ ...req.query, ...req.params });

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
                ...req.query,
                ...req.params,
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

    static async getMonthlyReport(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = MonthlyReportParamsSchema.parse(req.params);

            const summary = await AttendanceService.getMonthlyReport(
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

    static async downloadMonthlyReportCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = MonthlyReportParamsSchema.parse(req.params);

            const { fileName, stream } = await AttendanceService.createMonthlyReportCsv(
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

    static async downloadMonthlyReportPdf(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = MonthlyReportParamsSchema.parse(req.params);

            const { fileName, stream } = await AttendanceService.createMonthlyReportPdf(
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

    static async downloadMonthlyReportForEveryonePdf(
        req: Request,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const validatedData = MonthlyReportForEveryoneParamsSchema.parse(req.params);

            const { fileName, stream } =
                await AttendanceService.createMonthlyReportPdfForEveryone(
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

    static async downloadMonthlyAttendanceListPdf(
        req: Request,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const validatedData = MonthlyAttendanceListParamsSchema.parse(req.params);

            const { fileName, stream } = await AttendanceService.createMonthlyAttendanceListPdf(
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

    static async downloadMonthlyAttendanceListForEveryonePdf(
        req: Request,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const validatedData = MonthlyAttendanceListForEveryoneParamsSchema.parse(req.params);

            const { fileName, stream } =
                await AttendanceService.createMonthlyAttendanceListPdfForEveryone(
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

    static async downloadMonthlySummaryJson(req: Request, res: Response, next: NextFunction) {
        try {
            const validatedData = MonthlySummaryParamsSchema.parse(req.params);

            const { fileName, stream } = await AttendanceService.createMonthlySummaryJson(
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

    static async downloadMonthlySummaryForEveryoneJson(
        req: Request,
        res: Response,
        next: NextFunction,
    ) {
        try {
            const validatedData = MonthlySummaryForEveryoneParamsSchema.parse(req.params);

            const { fileName, stream } =
                await AttendanceService.createMonthlySummaryJsonForEveryone(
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
