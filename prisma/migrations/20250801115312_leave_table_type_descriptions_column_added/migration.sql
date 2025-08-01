/*
  Warnings:

  - Made the column `roleId` on table `Invite` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "Invite" DROP CONSTRAINT "Invite_roleId_fkey";

-- AlterTable
ALTER TABLE "Invite" ALTER COLUMN "roleId" SET NOT NULL;

-- AlterTable
ALTER TABLE "Leave" ADD COLUMN     "reason" TEXT,
ADD COLUMN     "type" TEXT DEFAULT 'Urlop wypoczynkowy';

-- AddForeignKey
ALTER TABLE "Invite" ADD CONSTRAINT "Invite_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
