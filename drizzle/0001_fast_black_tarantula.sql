CREATE TABLE `categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(50) NOT NULL,
	`nameTh` varchar(255) NOT NULL,
	`nameEn` varchar(255),
	`description` text,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `categories_id` PRIMARY KEY(`id`),
	CONSTRAINT `categories_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `fiscal_years` (
	`id` int AUTO_INCREMENT NOT NULL,
	`year` int NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `fiscal_years_id` PRIMARY KEY(`id`),
	CONSTRAINT `fiscal_years_year_unique` UNIQUE(`year`)
);
--> statement-breakpoint
CREATE TABLE `import_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`fileName` varchar(255) NOT NULL,
	`fileUrl` text,
	`totalRows` int DEFAULT 0,
	`successRows` int DEFAULT 0,
	`errorRows` int DEFAULT 0,
	`status` enum('processing','completed','failed') DEFAULT 'processing',
	`errorLog` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`createdBy` int,
	CONSTRAINT `import_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `indicator_targets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`indicatorId` int NOT NULL,
	`fiscalYear` int NOT NULL,
	`targetValue` decimal(15,4),
	`targetText` varchar(255),
	`targetMin` decimal(15,4),
	`targetMax` decimal(15,4),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `indicator_targets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `indicator_values` (
	`id` int AUTO_INCREMENT NOT NULL,
	`indicatorId` int NOT NULL,
	`fiscalYear` int NOT NULL,
	`numerator` decimal(15,4),
	`denominator` decimal(15,4),
	`actualValue` decimal(15,4),
	`actualText` text,
	`note` text,
	`status` enum('achieved','not_achieved','pending','na') DEFAULT 'pending',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdBy` int,
	`updatedBy` int,
	CONSTRAINT `indicator_values_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `indicators` (
	`id` int AUTO_INCREMENT NOT NULL,
	`categoryId` int NOT NULL,
	`subcategoryId` int,
	`edpexCode` varchar(50),
	`nameTh` text NOT NULL,
	`nameEn` text,
	`numeratorLabel` varchar(255),
	`denominatorLabel` varchar(255),
	`unit` varchar(100),
	`targetType` enum('min','max','exact','range') DEFAULT 'min',
	`responsibleUnit` varchar(100),
	`isActive` boolean NOT NULL DEFAULT true,
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdBy` int,
	CONSTRAINT `indicators_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reference_links` (
	`id` int AUTO_INCREMENT NOT NULL,
	`indicatorValueId` int NOT NULL,
	`url` text NOT NULL,
	`title` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reference_links_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `subcategories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`categoryId` int NOT NULL,
	`code` varchar(50) NOT NULL,
	`nameTh` varchar(255) NOT NULL,
	`nameEn` varchar(255),
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `subcategories_id` PRIMARY KEY(`id`)
);
