-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('draft', 'published');

-- AlterTable
ALTER TABLE "project"
ADD COLUMN "status" "ProjectStatus" NOT NULL DEFAULT 'published',
ADD COLUMN "featured" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "file"
ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "videoLink"
ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;
