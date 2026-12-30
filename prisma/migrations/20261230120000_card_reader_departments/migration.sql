ALTER TABLE "CardReader" ADD COLUMN "departmentId" TEXT;
CREATE INDEX "CardReader_departmentId_idx" ON "CardReader"("departmentId");
ALTER TABLE "CardReader" ADD CONSTRAINT "CardReader_departmentId_fkey"
    FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "DepartmentTravelTime" (
    "departmentAId" TEXT NOT NULL,
    "departmentBId" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DepartmentTravelTime_pkey" PRIMARY KEY ("departmentAId", "departmentBId"),
    CONSTRAINT "DepartmentTravelTime_order_check" CHECK ("departmentAId" COLLATE "C" < "departmentBId"),
    CONSTRAINT "DepartmentTravelTime_minutes_check" CHECK ("minutes" >= 0),
    CONSTRAINT "DepartmentTravelTime_departmentAId_fkey" FOREIGN KEY ("departmentAId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DepartmentTravelTime_departmentBId_fkey" FOREIGN KEY ("departmentBId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "DepartmentTravelTime_departmentBId_idx" ON "DepartmentTravelTime"("departmentBId");
