import { prisma } from "../../../config/database";
import {
  AddHolidayResponse,
  DeleteHolidayResponse,
  GetHolidaysForYearResponse,
} from "../../../types/models/holiday";
import { AppError, ErrorNames } from "../../../errors/errorHandler";

export class HolidayService {
  static fixedHolidays = [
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

  static async isHoliday(date: Date): Promise<boolean> {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const day = date.getUTCDate();
    const dayOfWeek = date.getUTCDay();

    if (dayOfWeek === 0) {
      return true;
    }

    // Sprawdzamy bazę danych
    const holidayFromDB = await prisma.holiday.findFirst({
      where: { date, deletedAt: null },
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

    return holidays.some((holiday) => holiday.getMonth() === month && holiday.getDate() === day);
  }

  static getEasterDate(year: number): Date {
    const f = Math.floor,
      G = year % 19,
      C = f(year / 100),
      H = (C - f(C / 4) - f((8 * C + 13) / 25) + 19 * G + 15) % 30,
      I = H - f(H / 28) * (1 - f(29 / (H + 1)) * f((21 - G) / 11)),
      J = (year + f(year / 4) + I + 2 - C + f(C / 4)) % 7,
      L = I - J,
      month = 3 + f((L + 40) / 44),
      day = L + 28 - 31 * f(month / 4);
    return new Date(year, month - 1, day);
  }

  static getEasterMonday(year: number): Date {
    const easter = this.getEasterDate(year);
    return new Date(
      easter.getFullYear(),
      easter.getMonth(),
      easter.getDate() + 1
    );
  }

  static getCorpusChristi(year: number): Date {
    const easter = this.getEasterDate(year);
    return new Date(
      easter.getFullYear(),
      easter.getMonth(),
      easter.getDate() + 60
    );
  }

  static getPentecost(year: number): Date {
    const easter = this.getEasterDate(year);
    return new Date(
      easter.getFullYear(),
      easter.getMonth(),
      easter.getDate() + 49
    );
  }

  static async getHolidaysForYear(
    year: number,
    db: Pick<typeof prisma, "holiday"> = prisma
  ): Promise<GetHolidaysForYearResponse[]> {
    const dbHolidays = await db.holiday.findMany({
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
      date: h.date.toLocaleDateString("pl-PL", { timeZone: "UTC" }),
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

    return [...formattedDbHolidays, ...generatedHolidays].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }

  static async addHoliday(
    name: string,
    date: string,
    isFixed: boolean
  ): Promise<AddHolidayResponse> {
    return await prisma.holiday.create({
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
  }

  static async getHolidaysForMonth(year: number, month: number) {
    const allHolidays = await this.getHolidaysForYear(year);

    return allHolidays.filter((h) => {
      const day = h.date.split(".")[0];
      const monthIn = h.date.split(".")[1];
      const yearIn = h.date.split(".")[2];
      const holidayDate = new Date(
        parseInt(yearIn),
        parseInt(monthIn) - 1,
        parseInt(day)
      );
      return holidayDate.getMonth() === month - 1; // Miesiące w JS są indeksowane od 0
    });
  }

  static async deleteHoliday(id: string): Promise<DeleteHolidayResponse> {
    const holiday = await prisma.holiday.findUnique({
      where: { id, deletedAt: null },
    });

    if (!holiday) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Holiday not found"
      );
    }

    await prisma.holiday.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { message: "Holiday deleted successfully" };
  }
}
