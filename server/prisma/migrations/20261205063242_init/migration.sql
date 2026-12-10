-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `role` ENUM('family', 'community', 'admin', 'police') NOT NULL,
    `status` ENUM('Active', 'Suspended') NOT NULL DEFAULT 'Active',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    INDEX `User_role_status_idx`(`role`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MissingCase` (
    `id` VARCHAR(191) NOT NULL,
    `caseCode` VARCHAR(191) NOT NULL,
    `familyUserId` VARCHAR(191) NOT NULL,
    `personName` VARCHAR(191) NOT NULL,
    `age` INTEGER NOT NULL,
    `isMinor` BOOLEAN NOT NULL DEFAULT false,
    `isVulnerable` BOOLEAN NOT NULL DEFAULT false,
    `lastSeenDate` VARCHAR(191) NOT NULL,
    `city` VARCHAR(191) NOT NULL,
    `approximateArea` VARCHAR(191) NOT NULL,
    `areaNote` VARCHAR(255) NOT NULL DEFAULT '',
    `description` TEXT NOT NULL,
    `photoAuthorized` BOOLEAN NOT NULL DEFAULT false,
    `status` VARCHAR(191) NOT NULL DEFAULT 'Submitted',
    `flagged` BOOLEAN NOT NULL DEFAULT false,
    `forwardedToPolice` BOOLEAN NOT NULL DEFAULT false,
    `policeVerified` BOOLEAN NOT NULL DEFAULT false,
    `policeVerificationStatus` VARCHAR(191) NOT NULL DEFAULT 'Not Forwarded',
    `contactPhone` VARCHAR(191) NOT NULL,
    `homeAddress` TEXT NOT NULL,
    `firReference` VARCHAR(191) NOT NULL,
    `policeStation` VARCHAR(191) NOT NULL DEFAULT '',
    `correctionRequests` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `MissingCase_caseCode_key`(`caseCode`),
    INDEX `MissingCase_familyUserId_idx`(`familyUserId`),
    INDEX `MissingCase_status_policeVerified_idx`(`status`, `policeVerified`),
    INDEX `MissingCase_city_approximateArea_idx`(`city`, `approximateArea`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CasePhoto` (
    `id` VARCHAR(191) NOT NULL,
    `caseId` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(191) NOT NULL,
    `storagePath` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CasePhoto_caseId_idx`(`caseId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CaseDocument` (
    `id` VARCHAR(191) NOT NULL,
    `caseId` VARCHAR(191) NOT NULL,
    `documentType` VARCHAR(191) NOT NULL DEFAULT 'FIR',
    `fileName` VARCHAR(191) NOT NULL,
    `storagePath` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CaseDocument_caseId_idx`(`caseId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Sighting` (
    `id` VARCHAR(191) NOT NULL,
    `sightingCode` VARCHAR(191) NOT NULL,
    `caseId` VARCHAR(191) NOT NULL,
    `reporterUserId` VARCHAR(191) NOT NULL,
    `sightingDate` VARCHAR(191) NOT NULL,
    `sightingTime` VARCHAR(191) NOT NULL,
    `city` VARCHAR(191) NOT NULL,
    `approximateArea` VARCHAR(191) NOT NULL,
    `landmarkNote` VARCHAR(255) NOT NULL DEFAULT '',
    `observation` TEXT NOT NULL,
    `status` VARCHAR(191) NOT NULL DEFAULT 'Pending Review',
    `reviewNote` VARCHAR(500) NOT NULL DEFAULT '',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Sighting_sightingCode_key`(`sightingCode`),
    INDEX `Sighting_caseId_idx`(`caseId`),
    INDEX `Sighting_reporterUserId_idx`(`reporterUserId`),
    INDEX `Sighting_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SightingPhoto` (
    `id` VARCHAR(191) NOT NULL,
    `sightingId` VARCHAR(191) NOT NULL,
    `fileName` VARCHAR(191) NOT NULL,
    `storagePath` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `SightingPhoto_sightingId_idx`(`sightingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AlertPreference` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `city` VARCHAR(191) NOT NULL,
    `areas` JSON NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `AlertPreference_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Notification` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `caseId` VARCHAR(191) NULL,
    `title` VARCHAR(191) NOT NULL,
    `message` TEXT NOT NULL,
    `read` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Notification_userId_read_idx`(`userId`, `read`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PoliceAssignment` (
    `id` VARCHAR(191) NOT NULL,
    `caseId` VARCHAR(191) NOT NULL,
    `policeUserId` VARCHAR(191) NOT NULL,
    `assignedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PoliceAssignment_policeUserId_idx`(`policeUserId`),
    UNIQUE INDEX `PoliceAssignment_caseId_policeUserId_key`(`caseId`, `policeUserId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CaseUpdate` (
    `id` VARCHAR(191) NOT NULL,
    `caseId` VARCHAR(191) NOT NULL,
    `authorId` VARCHAR(191) NULL,
    `authorRole` VARCHAR(191) NOT NULL,
    `message` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CaseUpdate_caseId_idx`(`caseId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InvestigationNote` (
    `id` VARCHAR(191) NOT NULL,
    `caseId` VARCHAR(191) NOT NULL,
    `authorId` VARCHAR(191) NOT NULL,
    `text` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `InvestigationNote_caseId_idx`(`caseId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `auditCode` VARCHAR(191) NOT NULL,
    `category` VARCHAR(191) NOT NULL,
    `actorId` VARCHAR(191) NULL,
    `actorName` VARCHAR(191) NOT NULL,
    `actorRole` VARCHAR(191) NOT NULL,
    `action` VARCHAR(191) NOT NULL,
    `targetId` VARCHAR(191) NOT NULL,
    `details` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `AuditLog_auditCode_key`(`auditCode`),
    INDEX `AuditLog_category_createdAt_idx`(`category`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `MissingCase` ADD CONSTRAINT `MissingCase_familyUserId_fkey` FOREIGN KEY (`familyUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CasePhoto` ADD CONSTRAINT `CasePhoto_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `MissingCase`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CaseDocument` ADD CONSTRAINT `CaseDocument_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `MissingCase`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Sighting` ADD CONSTRAINT `Sighting_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `MissingCase`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Sighting` ADD CONSTRAINT `Sighting_reporterUserId_fkey` FOREIGN KEY (`reporterUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SightingPhoto` ADD CONSTRAINT `SightingPhoto_sightingId_fkey` FOREIGN KEY (`sightingId`) REFERENCES `Sighting`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AlertPreference` ADD CONSTRAINT `AlertPreference_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notification` ADD CONSTRAINT `Notification_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notification` ADD CONSTRAINT `Notification_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `MissingCase`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PoliceAssignment` ADD CONSTRAINT `PoliceAssignment_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `MissingCase`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PoliceAssignment` ADD CONSTRAINT `PoliceAssignment_policeUserId_fkey` FOREIGN KEY (`policeUserId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CaseUpdate` ADD CONSTRAINT `CaseUpdate_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `MissingCase`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CaseUpdate` ADD CONSTRAINT `CaseUpdate_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InvestigationNote` ADD CONSTRAINT `InvestigationNote_caseId_fkey` FOREIGN KEY (`caseId`) REFERENCES `MissingCase`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InvestigationNote` ADD CONSTRAINT `InvestigationNote_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AuditLog` ADD CONSTRAINT `AuditLog_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
