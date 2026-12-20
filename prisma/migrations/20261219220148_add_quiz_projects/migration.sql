-- AlterTable
ALTER TABLE "Quiz" ADD COLUMN     "projectId" TEXT;

-- CreateTable
CREATE TABLE "QuizProject" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "adminId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuizProject_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "QuizProject_adminId_idx" ON "QuizProject"("adminId");

-- CreateIndex
CREATE INDEX "Quiz_projectId_idx" ON "Quiz"("projectId");

-- AddForeignKey
ALTER TABLE "QuizProject" ADD CONSTRAINT "QuizProject_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quiz" ADD CONSTRAINT "Quiz_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "QuizProject"("id") ON DELETE SET NULL ON UPDATE CASCADE;
