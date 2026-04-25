/*
  Warnings:

  - Added the optional column `readerIp` to the `CardReader` table.

*/
-- AlterTable
ALTER TABLE "CardReader" ADD COLUMN     "readerIp" TEXT;
