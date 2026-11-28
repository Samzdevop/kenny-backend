/*
  Warnings:

  - The values [PROPERTY_APPROVED,PROPERTY_REJECTED,NIN_VERIFIED,NIN_REJECTED,PAYMENT_CONFIRMATION] on the enum `NotificationType` will be removed. If these variants are still used in the database, this will fail.
  - The values [VENDOR] on the enum `Role` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `bulkId` on the `Notification` table. All the data in the column will be lost.
  - You are about to drop the column `deliveredAt` on the `Notification` table. All the data in the column will be lost.
  - You are about to drop the column `isBulk` on the `Notification` table. All the data in the column will be lost.
  - You are about to drop the column `sentAt` on the `Notification` table. All the data in the column will be lost.
  - You are about to drop the column `creditPoints` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `creditPointsPurchased` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `creditPointsUsed` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `department` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `employeeId` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `location` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `ninPhotoUrl` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `ninRejectionReason` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `ninVerificationStatus` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `ninVerifiedAt` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `ninVerifiedBy` on the `User` table. All the data in the column will be lost.
  - You are about to drop the `BulkNotification` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ChatMessage` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ChatParticipant` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ChatRequest` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ChatSession` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Contact` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `CreditPointSettings` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `CreditPurchase` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `CreditTransaction` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Document` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `EncryptionKey` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Favorite` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Inquiry` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Media` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `NewsletterSubscriber` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ProfessionalService` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Property` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `PropertyView` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ShortletBooking` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `StaffStatus` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `VendorAvailability` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "MaritalStatus" AS ENUM ('SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED', 'SEPARATED');

-- CreateEnum
CREATE TYPE "BloodGroup" AS ENUM ('A_POSITIVE', 'A_NEGATIVE', 'B_POSITIVE', 'B_NEGATIVE', 'AB_POSITIVE', 'AB_NEGATIVE', 'O_POSITIVE', 'O_NEGATIVE');

-- CreateEnum
CREATE TYPE "FacilityType" AS ENUM ('HOSPITAL', 'CLINIC', 'DIAGNOSTIC_CENTER', 'PHARMACY', 'SPECIALIST_CENTER', 'OTHER');

-- AlterEnum
BEGIN;
CREATE TYPE "NotificationType_new" AS ENUM ('GENERAL', 'ACCOUNT_VERIFIED', 'PATIENT_ACCESSED', 'RECORD_ADDED', 'VITAL_ADDED', 'PROFILE_UPDATED');
ALTER TABLE "Notification" ALTER COLUMN "type" TYPE "NotificationType_new" USING ("type"::text::"NotificationType_new");
ALTER TYPE "NotificationType" RENAME TO "NotificationType_old";
ALTER TYPE "NotificationType_new" RENAME TO "NotificationType";
DROP TYPE "public"."NotificationType_old";
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('ADMIN', 'STAFF', 'USER', 'MEDICAL_PERSONNEL');
ALTER TABLE "public"."User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "public"."Role_old";
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'USER';
COMMIT;

-- DropForeignKey
ALTER TABLE "ChatMessage" DROP CONSTRAINT "ChatMessage_senderId_fkey";

-- DropForeignKey
ALTER TABLE "ChatMessage" DROP CONSTRAINT "ChatMessage_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "ChatParticipant" DROP CONSTRAINT "ChatParticipant_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "ChatParticipant" DROP CONSTRAINT "ChatParticipant_userId_fkey";

-- DropForeignKey
ALTER TABLE "ChatRequest" DROP CONSTRAINT "ChatRequest_assignedStaffId_fkey";

-- DropForeignKey
ALTER TABLE "ChatRequest" DROP CONSTRAINT "ChatRequest_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "ChatRequest" DROP CONSTRAINT "ChatRequest_userId_fkey";

-- DropForeignKey
ALTER TABLE "ChatSession" DROP CONSTRAINT "ChatSession_assignedToId_fkey";

-- DropForeignKey
ALTER TABLE "ChatSession" DROP CONSTRAINT "ChatSession_initiatorId_fkey";

-- DropForeignKey
ALTER TABLE "ChatSession" DROP CONSTRAINT "ChatSession_propertyId_fkey";

-- DropForeignKey
ALTER TABLE "CreditPurchase" DROP CONSTRAINT "CreditPurchase_creditTransactionId_fkey";

-- DropForeignKey
ALTER TABLE "CreditPurchase" DROP CONSTRAINT "CreditPurchase_userId_fkey";

-- DropForeignKey
ALTER TABLE "CreditTransaction" DROP CONSTRAINT "CreditTransaction_propertyCreatorId_fkey";

-- DropForeignKey
ALTER TABLE "CreditTransaction" DROP CONSTRAINT "CreditTransaction_propertyId_fkey";

-- DropForeignKey
ALTER TABLE "CreditTransaction" DROP CONSTRAINT "CreditTransaction_userId_fkey";

-- DropForeignKey
ALTER TABLE "Document" DROP CONSTRAINT "Document_professionalServiceId_fkey";

-- DropForeignKey
ALTER TABLE "Document" DROP CONSTRAINT "Document_propertyId_fkey";

-- DropForeignKey
ALTER TABLE "Document" DROP CONSTRAINT "Document_uploadedById_fkey";

-- DropForeignKey
ALTER TABLE "Document" DROP CONSTRAINT "Document_vendorId_fkey";

-- DropForeignKey
ALTER TABLE "Favorite" DROP CONSTRAINT "Favorite_propertyId_fkey";

-- DropForeignKey
ALTER TABLE "Favorite" DROP CONSTRAINT "Favorite_userId_fkey";

-- DropForeignKey
ALTER TABLE "Inquiry" DROP CONSTRAINT "Inquiry_propertyId_fkey";

-- DropForeignKey
ALTER TABLE "Inquiry" DROP CONSTRAINT "Inquiry_userId_fkey";

-- DropForeignKey
ALTER TABLE "Inquiry" DROP CONSTRAINT "Inquiry_vendorId_fkey";

-- DropForeignKey
ALTER TABLE "Media" DROP CONSTRAINT "Media_propertyId_fkey";

-- DropForeignKey
ALTER TABLE "ProfessionalService" DROP CONSTRAINT "ProfessionalService_userId_fkey";

-- DropForeignKey
ALTER TABLE "Property" DROP CONSTRAINT "Property_staffId_fkey";

-- DropForeignKey
ALTER TABLE "Property" DROP CONSTRAINT "Property_vendorId_fkey";

-- DropForeignKey
ALTER TABLE "PropertyView" DROP CONSTRAINT "PropertyView_propertyId_fkey";

-- DropForeignKey
ALTER TABLE "PropertyView" DROP CONSTRAINT "PropertyView_viewerId_fkey";

-- DropForeignKey
ALTER TABLE "ShortletBooking" DROP CONSTRAINT "ShortletBooking_propertyId_fkey";

-- DropForeignKey
ALTER TABLE "ShortletBooking" DROP CONSTRAINT "ShortletBooking_userId_fkey";

-- DropForeignKey
ALTER TABLE "ShortletBooking" DROP CONSTRAINT "ShortletBooking_vendorId_fkey";

-- DropForeignKey
ALTER TABLE "StaffStatus" DROP CONSTRAINT "StaffStatus_staffId_fkey";

-- DropForeignKey
ALTER TABLE "VendorAvailability" DROP CONSTRAINT "VendorAvailability_vendorId_fkey";

-- DropIndex
DROP INDEX "Notification_bulkId_idx";

-- DropIndex
DROP INDEX "Notification_channel_idx";

-- DropIndex
DROP INDEX "Notification_priority_idx";

-- DropIndex
DROP INDEX "User_employeeId_idx";

-- DropIndex
DROP INDEX "User_employeeId_key";

-- DropIndex
DROP INDEX "User_ninVerificationStatus_idx";

-- AlterTable
ALTER TABLE "Notification" DROP COLUMN "bulkId",
DROP COLUMN "deliveredAt",
DROP COLUMN "isBulk",
DROP COLUMN "sentAt";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "creditPoints",
DROP COLUMN "creditPointsPurchased",
DROP COLUMN "creditPointsUsed",
DROP COLUMN "department",
DROP COLUMN "employeeId",
DROP COLUMN "location",
DROP COLUMN "ninPhotoUrl",
DROP COLUMN "ninRejectionReason",
DROP COLUMN "ninVerificationStatus",
DROP COLUMN "ninVerifiedAt",
DROP COLUMN "ninVerifiedBy",
ADD COLUMN     "isProfileComplete" BOOLEAN NOT NULL DEFAULT false;

-- DropTable
DROP TABLE "BulkNotification";

-- DropTable
DROP TABLE "ChatMessage";

-- DropTable
DROP TABLE "ChatParticipant";

-- DropTable
DROP TABLE "ChatRequest";

-- DropTable
DROP TABLE "ChatSession";

-- DropTable
DROP TABLE "Contact";

-- DropTable
DROP TABLE "CreditPointSettings";

-- DropTable
DROP TABLE "CreditPurchase";

-- DropTable
DROP TABLE "CreditTransaction";

-- DropTable
DROP TABLE "Document";

-- DropTable
DROP TABLE "EncryptionKey";

-- DropTable
DROP TABLE "Favorite";

-- DropTable
DROP TABLE "Inquiry";

-- DropTable
DROP TABLE "Media";

-- DropTable
DROP TABLE "NewsletterSubscriber";

-- DropTable
DROP TABLE "ProfessionalService";

-- DropTable
DROP TABLE "Property";

-- DropTable
DROP TABLE "PropertyView";

-- DropTable
DROP TABLE "ShortletBooking";

-- DropTable
DROP TABLE "StaffStatus";

-- DropTable
DROP TABLE "VendorAvailability";

-- DropEnum
DROP TYPE "BookingStatus";

-- DropEnum
DROP TYPE "ChatParticipantRole";

-- DropEnum
DROP TYPE "ChatRequestStatus";

-- DropEnum
DROP TYPE "ChatSessionStatus";

-- DropEnum
DROP TYPE "ChatType";

-- DropEnum
DROP TYPE "ContactStatus";

-- DropEnum
DROP TYPE "CreditTransactionStatus";

-- DropEnum
DROP TYPE "CreditTransactionType";

-- DropEnum
DROP TYPE "DocumentType";

-- DropEnum
DROP TYPE "InquiryStatus";

-- DropEnum
DROP TYPE "ListingType";

-- DropEnum
DROP TYPE "MediaType";

-- DropEnum
DROP TYPE "MeetingType";

-- DropEnum
DROP TYPE "PaymentMethod";

-- DropEnum
DROP TYPE "PaymentStatus";

-- DropEnum
DROP TYPE "PropertyListingStatus";

-- DropEnum
DROP TYPE "PropertyStatus";

-- DropEnum
DROP TYPE "PropertyType";

-- DropEnum
DROP TYPE "RentDuration";

-- DropEnum
DROP TYPE "SatisfactionStatus";

-- DropEnum
DROP TYPE "ServiceType";

-- CreateTable
CREATE TABLE "PatientProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "accessCode" TEXT NOT NULL,
    "dateOfBirth" TIMESTAMP(3) NOT NULL,
    "gender" "Gender" NOT NULL,
    "address" TEXT NOT NULL,
    "maritalStatus" "MaritalStatus" NOT NULL,
    "bloodGroup" "BloodGroup",
    "allergies" TEXT[],
    "healthConditions" TEXT[],
    "recentMedicalTests" TEXT[],
    "medications" TEXT[],
    "weight" DOUBLE PRECISION,
    "height" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PatientProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicalPersonnelProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "hospitalName" TEXT NOT NULL,
    "dateOfIncorporation" TIMESTAMP(3) NOT NULL,
    "facilityType" "FacilityType" NOT NULL,
    "hospitalAddress" TEXT NOT NULL,
    "branches" TEXT[],
    "workHours" JSONB NOT NULL,
    "licenseNumber" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "verifiedAt" TIMESTAMP(3),
    "verifiedBy" TEXT,
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MedicalPersonnelProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserDocument" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "container" TEXT,
    "medicalRecordId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicalRecord" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "recordType" TEXT NOT NULL,
    "recordDate" TIMESTAMP(3) NOT NULL,
    "doctorName" TEXT,
    "hospitalId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MedicalRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VitalRecord" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "bloodPressure" TEXT,
    "heartRate" INTEGER,
    "temperature" DOUBLE PRECISION,
    "respiratoryRate" INTEGER,
    "oxygenSaturation" INTEGER,
    "weight" DOUBLE PRECISION,
    "height" DOUBLE PRECISION,
    "bloodSugar" DOUBLE PRECISION,
    "notes" TEXT,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VitalRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Hospital" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "facilityType" "FacilityType",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Hospital_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HospitalVisit" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "hospitalId" TEXT NOT NULL,
    "visitDate" TIMESTAMP(3) NOT NULL,
    "reason" TEXT,
    "doctorName" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HospitalVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccessLog" (
    "id" TEXT NOT NULL,
    "medicalPersonnelId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "accessedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ipAddress" TEXT,
    "userAgent" TEXT,

    CONSTRAINT "AccessLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PatientProfile_userId_key" ON "PatientProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PatientProfile_patientId_key" ON "PatientProfile"("patientId");

-- CreateIndex
CREATE UNIQUE INDEX "PatientProfile_accessCode_key" ON "PatientProfile"("accessCode");

-- CreateIndex
CREATE INDEX "PatientProfile_patientId_idx" ON "PatientProfile"("patientId");

-- CreateIndex
CREATE INDEX "PatientProfile_accessCode_idx" ON "PatientProfile"("accessCode");

-- CreateIndex
CREATE UNIQUE INDEX "MedicalPersonnelProfile_userId_key" ON "MedicalPersonnelProfile"("userId");

-- CreateIndex
CREATE INDEX "MedicalPersonnelProfile_hospitalName_idx" ON "MedicalPersonnelProfile"("hospitalName");

-- CreateIndex
CREATE INDEX "MedicalPersonnelProfile_verificationStatus_idx" ON "MedicalPersonnelProfile"("verificationStatus");

-- CreateIndex
CREATE INDEX "UserDocument_patientId_idx" ON "UserDocument"("patientId");

-- CreateIndex
CREATE INDEX "UserDocument_medicalRecordId_idx" ON "UserDocument"("medicalRecordId");

-- CreateIndex
CREATE INDEX "MedicalRecord_patientId_idx" ON "MedicalRecord"("patientId");

-- CreateIndex
CREATE INDEX "MedicalRecord_recordType_idx" ON "MedicalRecord"("recordType");

-- CreateIndex
CREATE INDEX "MedicalRecord_recordDate_idx" ON "MedicalRecord"("recordDate");

-- CreateIndex
CREATE INDEX "VitalRecord_patientId_idx" ON "VitalRecord"("patientId");

-- CreateIndex
CREATE INDEX "VitalRecord_recordedAt_idx" ON "VitalRecord"("recordedAt");

-- CreateIndex
CREATE INDEX "Hospital_name_idx" ON "Hospital"("name");

-- CreateIndex
CREATE INDEX "HospitalVisit_patientId_idx" ON "HospitalVisit"("patientId");

-- CreateIndex
CREATE INDEX "HospitalVisit_hospitalId_idx" ON "HospitalVisit"("hospitalId");

-- CreateIndex
CREATE INDEX "HospitalVisit_visitDate_idx" ON "HospitalVisit"("visitDate");

-- CreateIndex
CREATE INDEX "AccessLog_medicalPersonnelId_idx" ON "AccessLog"("medicalPersonnelId");

-- CreateIndex
CREATE INDEX "AccessLog_patientId_idx" ON "AccessLog"("patientId");

-- CreateIndex
CREATE INDEX "AccessLog_accessedAt_idx" ON "AccessLog"("accessedAt");

-- CreateIndex
CREATE INDEX "User_googleId_idx" ON "User"("googleId");

-- AddForeignKey
ALTER TABLE "PatientProfile" ADD CONSTRAINT "PatientProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicalPersonnelProfile" ADD CONSTRAINT "MedicalPersonnelProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserDocument" ADD CONSTRAINT "UserDocument_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserDocument" ADD CONSTRAINT "UserDocument_medicalRecordId_fkey" FOREIGN KEY ("medicalRecordId") REFERENCES "MedicalRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicalRecord" ADD CONSTRAINT "MedicalRecord_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicalRecord" ADD CONSTRAINT "MedicalRecord_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VitalRecord" ADD CONSTRAINT "VitalRecord_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalVisit" ADD CONSTRAINT "HospitalVisit_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HospitalVisit" ADD CONSTRAINT "HospitalVisit_hospitalId_fkey" FOREIGN KEY ("hospitalId") REFERENCES "Hospital"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccessLog" ADD CONSTRAINT "AccessLog_medicalPersonnelId_fkey" FOREIGN KEY ("medicalPersonnelId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AccessLog" ADD CONSTRAINT "AccessLog_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
