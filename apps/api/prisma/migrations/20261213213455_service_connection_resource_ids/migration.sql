-- AlterTable
ALTER TABLE "service_connection" ADD COLUMN     "resourceIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
