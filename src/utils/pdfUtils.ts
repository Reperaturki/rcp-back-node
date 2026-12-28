import PDFDocument from "pdfkit-table";
import { GetMonthlyReportResponse } from "../types/models/attendance";

export type SummaryData = {
  totalWorked: string;
  overtimeWeekdays: string;
  required: string;
  overtimeSaturdays: string;
  deficit: string;
  overtimeTotal: string;
};

export class PDFSectionBuilder {
  public doc: InstanceType<typeof PDFDocument>;
  private year: string;
  private month: string;

  constructor(date: Date, doc?: InstanceType<typeof PDFDocument>) {
    this.doc =
      doc ??
      new PDFDocument({
        margins: {
          top: 12,
          bottom: 0,
          left: 30,
          right: 30,
        },
      });

    this.year = date.toLocaleDateString("default", {
      year: "numeric",
    });
    this.month = date.toLocaleDateString("pl-PL", { month: "long" });
    this.month = this.month.charAt(0).toUpperCase() + this.month.slice(1);
  }

  setFont(fontName: string, fontPath: string) {
    this.doc.registerFont(fontName, fontPath);
    this.doc.font(fontName);
  }

  drawJustifiedRow(leftText: string, rightText: string, fontSize: number = 10) {
    this.doc.fontSize(fontSize);
    const y = this.doc.y;
    this.doc.text(leftText, this.doc.page.margins.left, y);

    const rightTextWidth = this.doc.widthOfString(rightText);
    const pageWidth = this.doc.page.width;
    const rightX = pageWidth - this.doc.page.margins.right - rightTextWidth;

    this.doc.text(rightText, rightX, y);
    this.doc.x = this.doc.page.margins.left;
  }

  drawDivider(
    yOffset: number = 5,
    options?: { color?: string; width?: number }
  ) {
    const { left, right } = this.doc.page.margins;
    const xStart = left;
    const xEnd = this.doc.page.width - right;
    this.doc.y += yOffset;
    const y = this.doc.y;
    this.doc
      .moveTo(xStart, y)
      .lineTo(xEnd, y)
      .strokeColor(options?.color || "#aaa")
      .lineWidth(options?.width || 1)
      .stroke();
    this.doc.y += yOffset;
  }

  addErrorPage(error: string) {
    this.doc
      .rect(
        this.doc.page.margins.left,
        this.doc.page.margins.top,
        this.doc.page.width -
          this.doc.page.margins.left -
          this.doc.page.margins.right,
        this.doc.page.height -
          this.doc.page.margins.top -
          this.doc.page.margins.bottom
      )
      .fill("#FFFFFF");
    this.doc.moveDown();
    this.doc
      .fillColor("red")
      .fontSize(14)
      .text(`Błąd generowania danych. Powód: ${error}`, {
        align: "center",
      });
  }

  async addMonthlyReport(
    fullName: string,
    report: GetMonthlyReportResponse,
    reportData: GetMonthlyReportResponse["reportData"]
  ) {
    const summaryData: SummaryData = {
      totalWorked: `${String(report.totalWorkedHours).padStart(
        2,
        "0"
      )}:${String(report.totalWorkedMinutes).padStart(2, "0")}`,
      required: `${String(report.requiredMonthlyHours).padStart(
        2,
        "0"
      )}:${String(report.requiredMonthlyMinutes).padStart(2, "0")}`,
      deficit: `${String(report.missingNormHours).padStart(2, "0")}:${String(
        report.missingNormMinutes
      ).padStart(2, "0")}`,
      overtimeWeekdays: `${String(report.overtimeWeekdaysHours).padStart(
        2,
        "0"
      )}:${String(report.overtimeWeekdaysMinutes).padStart(2, "0")}`,
      overtimeSaturdays: `${String(report.overtimeSaturdaysHours).padStart(
        2,
        "0"
      )}:${String(report.overtimeSaturdaysMinutes).padStart(2, "0")}`,
      overtimeTotal: `${String(report.finalOvertimeHours).padStart(
        2,
        "0"
      )}:${String(report.finalOvertimeMinutes).padStart(2, "0")}`,
    };

    this.doc
      .fontSize(18)
      .text(`${this.month} ${this.year}\n${fullName}`, { align: "center" });

    this.drawDivider(5);
    this.drawJustifiedRow(
      "Czas pracy:".padEnd(15) + summaryData.totalWorked,
      `Tydzień: ${summaryData.overtimeWeekdays}`,
      12
    );
    this.drawJustifiedRow(
      "Norma:".padEnd(15) + summaryData.required,
      `Soboty: ${summaryData.overtimeSaturdays}`,
      12
    );
    this.drawJustifiedRow(
      "Różnica:".padEnd(15) + summaryData.deficit,
      `Łącznie: ${summaryData.overtimeTotal}`,
      12
    );
    this.doc.moveDown();

    await this.doc.table(
      {
        headers: [
          "Data",
          "Start",
          "Koniec",
          "Wymagane",
          "Przepracowane",
          "Przerwy (min)",
        ],
        rows: reportData.map((row) => [
          row.date,
          row.startTime,
          row.endTime,
          row.requiredHours !== 0 || row.requiredMinutes !== 0
            ? String(row.requiredHours).padStart(2, "0") +
              ":" +
              String(row.requiredMinutes).padStart(2, "0")
            : row.type === "Leave"
            ? "UR"
            : "-",
          row.workedHours !== 0 || row.workedMinutes !== 0
            ? String(row.workedHours).padStart(2, "0") +
              ":" +
              String(row.workedMinutes).padStart(2, "0")
            : row.type === "Leave"
            ? "UR"
            : "-",
          row.shortBreakTime.toString(),
        ]),
      },
      {
        prepareHeader: () => this.doc.font("OpenSans").fontSize(10),
        prepareRow: () => this.doc.font("OpenSans").fontSize(9),
        columnsSize: [80, 80, 80, 100, 100, 100],
        padding: [0, 3, 0, 3],
        columnSpacing: 5,
        endOfPageThreshold: 0.02,
        divider: {
          header: { disabled: false, width: 1, opacity: 1 },
          horizontal: { disabled: false, width: 0.5, opacity: 0.5 },
        },
      }
    );
  }

  async addAttendanceList(
    fullName: string,
    reportData: GetMonthlyReportResponse["reportData"]
  ) {
    this.doc.fontSize(18).text(`Lista obecności\n${this.month} ${this.year}`, {
      align: "center",
    });
    this.doc.moveDown();

    this.drawJustifiedRow(
      `Pracownik: ${fullName}`,
      "Podpis: .......................",
      12
    );

    this.doc.moveDown();

    await this.doc.table(
      {
        headers: ["Data", "Dzień tygodnia", "Czy obecny?"],
        rows: reportData.map((row) => {
          const [day, month, year] = row.date.split(".");
          const isoDate = `${year}-${month.padStart(2, "0")}-${day.padStart(
            2,
            "0"
          )}`;
          const weekday = new Date(isoDate).toLocaleDateString("pl-PL", {
            weekday: "long",
          });

          return [
            row.date,
            weekday,
            row.startTime !== "-"
              ? "| TAK |"
              : row.type === "Leave"
              ? "| UR |"
              : "NIE",
          ];
        }),
      },
      {
        prepareHeader: () => this.doc.font("OpenSans").fontSize(10),
        prepareRow: () => this.doc.font("OpenSans").fontSize(9),
        columnsSize: [180, 180, 180],
        padding: [0, 3, 0, 3],
        columnSpacing: 5,
        endOfPageThreshold: 0.02,
        divider: {
          header: { disabled: false, width: 1, opacity: 1 },
          horizontal: { disabled: false, width: 0.5, opacity: 0.5 },
        },
      }
    );
  }
}
