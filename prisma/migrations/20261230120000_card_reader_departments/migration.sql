-- CreateTable
CREATE TABLE "_CardReaderToDepartment" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_CardReaderToDepartment_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_CardReaderToDepartment_B_index" ON "_CardReaderToDepartment"("B");

-- AddForeignKey
ALTER TABLE "_CardReaderToDepartment" ADD CONSTRAINT "_CardReaderToDepartment_A_fkey" FOREIGN KEY ("A") REFERENCES "CardReader"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CardReaderToDepartment" ADD CONSTRAINT "_CardReaderToDepartment_B_fkey" FOREIGN KEY ("B") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;
