ALTER TABLE "Attendance" ADD COLUMN "outsideDepartment" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "Attendance_employeeId_timestamp_idx" ON "Attendance"("employeeId", "timestamp");
