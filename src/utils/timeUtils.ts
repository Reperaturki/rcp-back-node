import Holidays from 'date-holidays';
import { HolidaysTypes } from 'date-holidays';

export class TimeUtilities {
  static roundTime(
    hours: number,
    minutes: number
  ): { hours: number; minutes: number } {
    if (minutes === 0) {
      return { hours, minutes };
    } else if (minutes <= 30) {
      return { hours, minutes: 30 };
    } else {
      return { hours: hours + 1, minutes: 0 };
    }
  }

  static countWorkingDaysWithHolidays(
    startStr: string | Date,
    endStr: string | Date
  ): { totalDays: number; workingDays: number } {
    const start = new Date(startStr);
    const end = new Date(endStr);
    const hd = new Holidays('PL', { types: ['public'] }); // Polska

    let totalDays = 0;
    let workingDays = 0;

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      totalDays++;
      const day = d.getDay();
      const isHoliday = hd.isHoliday(d);

      if (day !== 0 && day !== 6 && !isHoliday) {
        workingDays++;
      }
    }

    return { totalDays, workingDays };
  }

  static formatDateYYYYMMDD(
    dateInput: Date | string,
    divider: string = '-'
  ): string {
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;

    if (isNaN(date.getTime())) {
      throw new Error('Invalid date input');
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}${divider}${month}${divider}${day}`;
  }
}
