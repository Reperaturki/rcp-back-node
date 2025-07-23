/*
  Warnings:

  - You are about to drop the column `deletedAt` on the `Leave` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Leave" DROP COLUMN "deletedAt",
ADD COLUMN     "rejectedAt" TIMESTAMP(3);
