CREATE TABLE `action_plan_updates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`actionPlanId` int NOT NULL,
	`updateDate` timestamp NOT NULL DEFAULT (now()),
	`progressBefore` int,
	`progressAfter` int,
	`description` text,
	`createdBy` int,
	CONSTRAINT `action_plan_updates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `action_plans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fiscalYear` int NOT NULL,
	`edpexCategoryId` int,
	`edpexItemId` int,
	`selfAssessmentId` int,
	`title` varchar(255) NOT NULL,
	`description` text,
	`ofiSource` text,
	`actionRequired` text,
	`responsiblePerson` varchar(255),
	`responsibleUnit` varchar(255),
	`startDate` timestamp,
	`dueDate` timestamp,
	`completedDate` timestamp,
	`progress` int DEFAULT 0,
	`status` enum('planned','in_progress','completed','delayed','cancelled') DEFAULT 'planned',
	`priority` enum('low','medium','high','critical') DEFAULT 'medium',
	`outcome` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdBy` int,
	`updatedBy` int,
	CONSTRAINT `action_plans_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `benchmarking_data` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fiscalYear` int NOT NULL,
	`indicatorId` int,
	`edpexItemId` int,
	`institutionName` varchar(255) NOT NULL,
	`institutionType` enum('internal','national','international','best_practice') DEFAULT 'national',
	`value` decimal(15,4),
	`valueText` varchar(255),
	`sourceDescription` text,
	`sourceUrl` text,
	`dataYear` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdBy` int,
	CONSTRAINT `benchmarking_data_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `edpex_categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`categoryNumber` int NOT NULL,
	`nameTh` varchar(255) NOT NULL,
	`nameEn` varchar(255),
	`description` text,
	`maxScore` int NOT NULL,
	`categoryType` enum('process','result') NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `edpex_categories_id` PRIMARY KEY(`id`),
	CONSTRAINT `edpex_categories_categoryNumber_unique` UNIQUE(`categoryNumber`)
);
--> statement-breakpoint
CREATE TABLE `edpex_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`edpexCategoryId` int NOT NULL,
	`itemCode` varchar(20) NOT NULL,
	`nameTh` varchar(500) NOT NULL,
	`nameEn` varchar(500),
	`description` text,
	`maxScore` int NOT NULL,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `edpex_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `edpex_questions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`edpexItemId` int NOT NULL,
	`questionCode` varchar(20) NOT NULL,
	`questionTh` text NOT NULL,
	`questionEn` text,
	`questionType` enum('how','what') DEFAULT 'how',
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `edpex_questions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `edpex_scoring` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fiscalYear` int NOT NULL,
	`edpexCategoryId` int NOT NULL,
	`rawScore` decimal(5,2),
	`weightedScore` decimal(6,2),
	`maxPossibleScore` int NOT NULL,
	`scoringMethod` enum('self_assessment','external_review','combined') DEFAULT 'self_assessment',
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`scoredBy` int,
	CONSTRAINT `edpex_scoring_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `edpex_total_scores` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fiscalYear` int NOT NULL,
	`processScore` decimal(6,2),
	`resultScore` decimal(6,2),
	`totalScore` decimal(7,2),
	`bandLevel` varchar(50),
	`status` enum('draft','finalized') DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`approvedBy` int,
	CONSTRAINT `edpex_total_scores_id` PRIMARY KEY(`id`),
	CONSTRAINT `edpex_total_scores_fiscalYear_unique` UNIQUE(`fiscalYear`)
);
--> statement-breakpoint
CREATE TABLE `evidences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fiscalYear` int NOT NULL,
	`edpexCategoryId` int,
	`edpexItemId` int,
	`indicatorId` int,
	`selfAssessmentId` int,
	`title` varchar(255) NOT NULL,
	`description` text,
	`fileUrl` text,
	`fileKey` varchar(255),
	`fileName` varchar(255),
	`fileType` varchar(100),
	`fileSize` int,
	`evidenceType` enum('document','report','image','video','link','other') DEFAULT 'document',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdBy` int,
	CONSTRAINT `evidences_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `gap_analysis` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fiscalYear` int NOT NULL,
	`edpexCategoryId` int,
	`edpexItemId` int,
	`indicatorId` int,
	`currentScore` decimal(5,2),
	`targetScore` decimal(5,2),
	`gapScore` decimal(5,2),
	`gapPercentage` decimal(5,2),
	`analysisDescription` text,
	`rootCause` text,
	`recommendedActions` text,
	`priority` enum('low','medium','high','critical') DEFAULT 'medium',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`analyzedBy` int,
	CONSTRAINT `gap_analysis_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `organizational_profile` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fiscalYear` int NOT NULL,
	`section` enum('P1','P2') NOT NULL,
	`subsection` varchar(50) NOT NULL,
	`title` varchar(255) NOT NULL,
	`content` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`updatedBy` int,
	CONSTRAINT `organizational_profile_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `self_assessments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fiscalYear` int NOT NULL,
	`edpexItemId` int NOT NULL,
	`approachScore` int,
	`deploymentScore` int,
	`learningScore` int,
	`integrationScore` int,
	`levelScore` int,
	`trendScore` int,
	`comparisonScore` int,
	`integrationResultScore` int,
	`overallScore` decimal(5,2),
	`strengthDescription` text,
	`ofiDescription` text,
	`status` enum('draft','submitted','reviewed','approved') DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`assessedBy` int,
	`reviewedBy` int,
	CONSTRAINT `self_assessments_id` PRIMARY KEY(`id`)
);
