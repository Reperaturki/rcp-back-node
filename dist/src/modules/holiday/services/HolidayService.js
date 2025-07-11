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
exports.HolidayService = void 0;
const database_1 = require("../../../config/database");
const errorHandler_1 = require("../../../errors/errorHandler");
class HolidayService {
    static isHoliday(date) {
        return __awaiter(this, void 0, void 0, function* () {
            const year = date.getFullYear();
            const month = date.getMonth();
            const day = date.getDate();
            const dayOfWeek = date.getDay();
            if (dayOfWeek === 0) {
                return true;
            }
            // Sprawdzamy bazę danych
            const holidayFromDB = yield database_1.prisma.holiday.findFirst({
                where: { date },
            });
            if (holidayFromDB) {
                return true;
            }
            // Sprawdzamy święta stałe
            if (this.fixedHolidays.some((h) => h.month === month && h.day === day)) {
                return true;
            }
            // Sprawdzamy święta ruchome
            const easter = this.getEasterDate(year);
            const holidays = [
                easter,
                this.getEasterMonday(year),
                this.getCorpusChristi(year),
                this.getPentecost(year),
            ];
            return holidays.some((holiday) => holiday.getTime() === date.getTime());
        });
    }
    static getEasterDate(year) {
        const f = Math.floor, G = year % 19, C = f(year / 100), H = (C - f(C / 4) - f((8 * C + 13) / 25) + 19 * G + 15) % 30, I = H - f(H / 28) * (1 - f(29 / (H + 1)) * f((21 - G) / 11)), J = (year + f(year / 4) + I + 2 - C + f(C / 4)) % 7, L = I - J, month = 3 + f((L + 40) / 44), day = L + 28 - 31 * f(month / 4);
        return new Date(year, month - 1, day);
    }
    static getEasterMonday(year) {
        const easter = this.getEasterDate(year);
        return new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + 1);
    }
    static getCorpusChristi(year) {
        const easter = this.getEasterDate(year);
        return new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + 60);
    }
    static getPentecost(year) {
        const easter = this.getEasterDate(year);
        return new Date(easter.getFullYear(), easter.getMonth(), easter.getDate() + 49);
    }
    static getHolidaysForYear(year) {
        return __awaiter(this, void 0, void 0, function* () {
            const dbHolidays = yield database_1.prisma.holiday.findMany({
                where: {
                    date: {
                        gte: new Date(`${year}-01-01`),
                        lte: new Date(`${year}-12-31`),
                    },
                    deletedAt: null,
                },
                select: {
                    id: true,
                    name: true,
                    date: true,
                    isFixed: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            // Zamiana wszystkich dat z bazy na string
            const formattedDbHolidays = dbHolidays.map((h) => ({
                name: h.name,
                date: new Date(h.date).toLocaleDateString("pl-PL"),
                id: h.id,
                isFixed: h.isFixed,
                createdAt: h.createdAt,
                updatedAt: h.updatedAt,
            }));
            const generatedHolidays = [
                ...this.fixedHolidays.map((h) => ({
                    name: h.name,
                    date: new Date(year, h.month, h.day).toLocaleDateString("pl-PL"),
                })),
                {
                    name: "Wielkanoc",
                    date: this.getEasterDate(year).toLocaleDateString("pl-PL"),
                },
                {
                    name: "Poniedziałek Wielkanocny",
                    date: this.getEasterMonday(year).toLocaleDateString("pl-PL"),
                },
                {
                    name: "Boże Ciało",
                    date: this.getCorpusChristi(year).toLocaleDateString("pl-PL"),
                },
                {
                    name: "Zesłanie Ducha Świętego",
                    date: this.getPentecost(year).toLocaleDateString("pl-PL"),
                },
            ];
            return [...formattedDbHolidays, ...generatedHolidays].sort((a, b) => a.date.localeCompare(b.date));
        });
    }
    static addHoliday(name, date, isFixed) {
        return __awaiter(this, void 0, void 0, function* () {
            return yield database_1.prisma.holiday.create({
                data: { name, date: new Date(date), isFixed },
                select: {
                    id: true,
                    name: true,
                    isFixed: true,
                    date: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
        });
    }
    static getHolidaysForMonth(year, month) {
        return __awaiter(this, void 0, void 0, function* () {
            const allHolidays = yield this.getHolidaysForYear(year);
            return allHolidays.filter((h) => {
                const day = h.date.split(".")[0];
                const monthIn = h.date.split(".")[1];
                const yearIn = h.date.split(".")[2];
                const holidayDate = new Date(parseInt(yearIn), parseInt(monthIn) - 1, parseInt(day));
                return holidayDate.getMonth() === month - 1; // Miesiące w JS są indeksowane od 0
            });
        });
    }
    static deleteHoliday(id) {
        return __awaiter(this, void 0, void 0, function* () {
            const holiday = yield database_1.prisma.holiday.findUnique({
                where: { id, deletedAt: null },
            });
            if (!holiday) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "Holiday not found");
            }
            yield database_1.prisma.holiday.update({
                where: { id },
                data: { deletedAt: new Date() },
            });
            return { message: "Holiday deleted successfully" };
        });
    }
}
exports.HolidayService = HolidayService;
HolidayService.fixedHolidays = [
    { month: 0, day: 1, name: "Nowy Rok" },
    { month: 0, day: 6, name: "Święto Trzech Króli" },
    { month: 4, day: 1, name: "Święto Pracy" },
    { month: 4, day: 3, name: "Święto Konstytucji 3 Maja" },
    { month: 7, day: 15, name: "Wniebowzięcie NMP" },
    { month: 10, day: 1, name: "Wszystkich Świętych" },
    { month: 10, day: 11, name: "Święto Niepodległości" },
    { month: 11, day: 25, name: "Boże Narodzenie (I dzień)" },
    { month: 11, day: 26, name: "Boże Narodzenie (II dzień)" },
];
