-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "postgis";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('CITIZEN', 'AUTHORITY', 'CREW', 'ADMIN');

-- CreateEnum
CREATE TYPE "Status" AS ENUM ('REPORTED', 'VERIFIED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "Severity" AS ENUM ('MINOR', 'MODERATE', 'SEVERE', 'CRITICAL');

-- CreateEnum
CREATE TYPE "LeakCategory" AS ENUM ('PIPE_BURST', 'TAP_LEAK', 'UNDERGROUND', 'VALVE_LEAK', 'METER_LEAK', 'OTHER');

-- CreateEnum
CREATE TYPE "FlowRate" AS ENUM ('DRIP', 'STREAM', 'GUSH', 'FLOOD');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "name" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'CITIZEN',
    "points" INTEGER NOT NULL DEFAULT 0,
    "trustScore" DOUBLE PRECISION NOT NULL DEFAULT 100.0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Leak" (
    "id" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "address" TEXT NOT NULL,
    "landmark" TEXT,
    "photoUrl" TEXT NOT NULL,
    "photoHash" TEXT,
    "exifData" JSONB,
    "severity" "Severity" NOT NULL,
    "category" "LeakCategory" NOT NULL DEFAULT 'PIPE_BURST',
    "flowRate" "FlowRate" NOT NULL,
    "description" TEXT,
    "estimatedDuration" INTEGER,
    "status" "Status" NOT NULL DEFAULT 'REPORTED',
    "priorityScore" INTEGER NOT NULL DEFAULT 0,
    "waterLossRate" DOUBLE PRECISION,
    "estimatedCost" DOUBLE PRECISION,
    "clusterId" TEXT,
    "reporterId" TEXT NOT NULL,
    "assignedCrewId" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolvedByCrewId" TEXT,
    "resolutionPhotoUrl" TEXT,
    "resolutionNotes" TEXT,
    "isFlagged" BOOLEAN NOT NULL DEFAULT false,
    "flagReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Leak_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cluster" (
    "id" TEXT NOT NULL,
    "centerLatitude" DOUBLE PRECISION NOT NULL,
    "centerLongitude" DOUBLE PRECISION NOT NULL,
    "radius" DOUBLE PRECISION NOT NULL DEFAULT 100.0,
    "totalReports" INTEGER NOT NULL DEFAULT 0,
    "priorityScore" INTEGER NOT NULL DEFAULT 0,
    "status" "Status" NOT NULL DEFAULT 'REPORTED',
    "assignedCrewId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cluster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Crew" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "currentLatitude" DOUBLE PRECISION,
    "currentLongitude" DOUBLE PRECISION,
    "availability" BOOLEAN NOT NULL DEFAULT true,
    "expertise" TEXT[],
    "totalResolved" INTEGER NOT NULL DEFAULT 0,
    "avgResponseTime" DOUBLE PRECISION,
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 5.0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Crew_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeakUpvote" (
    "id" TEXT NOT NULL,
    "leakId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeakUpvote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Comment" (
    "id" TEXT NOT NULL,
    "content" VARCHAR(200) NOT NULL,
    "leakId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Comment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StatusHistory" (
    "id" TEXT NOT NULL,
    "leakId" TEXT NOT NULL,
    "oldStatus" "Status" NOT NULL,
    "newStatus" "Status" NOT NULL,
    "changedBy" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OTP" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OTP_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_phone_idx" ON "User"("phone");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE INDEX "Leak_status_idx" ON "Leak"("status");

-- CreateIndex
CREATE INDEX "Leak_latitude_longitude_idx" ON "Leak"("latitude", "longitude");

-- CreateIndex
CREATE INDEX "Leak_reporterId_idx" ON "Leak"("reporterId");

-- CreateIndex
CREATE INDEX "Leak_clusterId_idx" ON "Leak"("clusterId");

-- CreateIndex
CREATE INDEX "Leak_createdAt_idx" ON "Leak"("createdAt");

-- CreateIndex
CREATE INDEX "Cluster_status_idx" ON "Cluster"("status");

-- CreateIndex
CREATE INDEX "Cluster_centerLatitude_centerLongitude_idx" ON "Cluster"("centerLatitude", "centerLongitude");

-- CreateIndex
CREATE UNIQUE INDEX "Crew_phone_key" ON "Crew"("phone");

-- CreateIndex
CREATE INDEX "Crew_phone_idx" ON "Crew"("phone");

-- CreateIndex
CREATE INDEX "Crew_availability_idx" ON "Crew"("availability");

-- CreateIndex
CREATE INDEX "LeakUpvote_leakId_idx" ON "LeakUpvote"("leakId");

-- CreateIndex
CREATE UNIQUE INDEX "LeakUpvote_leakId_userId_key" ON "LeakUpvote"("leakId", "userId");

-- CreateIndex
CREATE INDEX "Comment_leakId_idx" ON "Comment"("leakId");

-- CreateIndex
CREATE INDEX "StatusHistory_leakId_idx" ON "StatusHistory"("leakId");

-- CreateIndex
CREATE INDEX "OTP_identifier_idx" ON "OTP"("identifier");

-- CreateIndex
CREATE INDEX "OTP_expiresAt_idx" ON "OTP"("expiresAt");

-- AddForeignKey
ALTER TABLE "Leak" ADD CONSTRAINT "Leak_clusterId_fkey" FOREIGN KEY ("clusterId") REFERENCES "Cluster"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Leak" ADD CONSTRAINT "Leak_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Leak" ADD CONSTRAINT "Leak_assignedCrewId_fkey" FOREIGN KEY ("assignedCrewId") REFERENCES "Crew"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cluster" ADD CONSTRAINT "Cluster_assignedCrewId_fkey" FOREIGN KEY ("assignedCrewId") REFERENCES "Crew"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeakUpvote" ADD CONSTRAINT "LeakUpvote_leakId_fkey" FOREIGN KEY ("leakId") REFERENCES "Leak"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeakUpvote" ADD CONSTRAINT "LeakUpvote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_leakId_fkey" FOREIGN KEY ("leakId") REFERENCES "Leak"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusHistory" ADD CONSTRAINT "StatusHistory_leakId_fkey" FOREIGN KEY ("leakId") REFERENCES "Leak"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusHistory" ADD CONSTRAINT "StatusHistory_changedBy_fkey" FOREIGN KEY ("changedBy") REFERENCES "Crew"("id") ON DELETE SET NULL ON UPDATE CASCADE;
