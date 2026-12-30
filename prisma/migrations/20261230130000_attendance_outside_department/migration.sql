ALTER TABLE "Attendance"
    ADD COLUMN "outsideDepartment" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "travelMinutes" INTEGER,
    ADD CONSTRAINT "Attendance_travelMinutes_check" CHECK (
        "travelMinutes" IS NULL OR ("outsideDepartment" AND "travelMinutes" >= 0)
    );

CREATE INDEX "Attendance_employeeId_timestamp_idx" ON "Attendance"("employeeId", "timestamp");
