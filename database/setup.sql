-- Husdjursportalen: återskapa databasen från grunden.
-- OBS: DROP DATABASE tar bort husdjursportalen_v2 och allt innehåll i den.
DROP DATABASE IF EXISTS `husdjursportalen_v2`;

CREATE DATABASE `husdjursportalen_v2` CHARACTER SET utf8mb4 COLLATE utf8mb4_swedish_ci;

USE `husdjursportalen_v2`;
-- MySQL 8.0+ / InnoDB / utf8mb4
-- Denna fil återskapar databasen från grunden. Befintliga data i databasen raderas.
-- Designfrågor som saknar beslut är markerade med TODO nedan.

-- TODO: Bekräfta om users ska ha profilnamn/telefonfält utöver fälten nedan; sådana finns i den alternativa uppladdade setup.sql men är inte specificerade i den granskade modellen.
CREATE TABLE `users` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,
    `password_hash` VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,
    `role` ENUM('USER', 'ADMIN', 'MODERATOR') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'USER',
    `email_verified_at` DATETIME DEFAULT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_users_email` (`email`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `seller_profiles` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `seller_type` ENUM('PRIVATE', 'BUSINESS') COLLATE utf8mb4_unicode_ci NOT NULL,
    `display_name` VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
    `profile_image` VARCHAR(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    `description` TEXT COLLATE utf8mb4_unicode_ci,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_seller_profiles_user` (`user_id`),
    CONSTRAINT `fk_seller_profiles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `business_details` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `seller_profile_id` BIGINT UNSIGNED NOT NULL,
    `company_name` VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,
    `organization_number` VARCHAR(50) COLLATE utf8mb4_unicode_ci NOT NULL,
    `business_email` VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    `business_address` VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_business_details_seller` (`seller_profile_id`),
    UNIQUE KEY `uq_business_details_org_number` (`organization_number`),
    CONSTRAINT `fk_business_details_seller_profile` FOREIGN KEY (`seller_profile_id`) REFERENCES `seller_profiles` (`id`) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `categories` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `parent_category_id` BIGINT UNSIGNED DEFAULT NULL,
    `name` VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
    `slug` VARCHAR(120) COLLATE utf8mb4_unicode_ci NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_categories_slug` (`slug`),
    KEY `idx_categories_parent` (`parent_category_id`),
    CONSTRAINT `fk_categories_parent` FOREIGN KEY (`parent_category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `ads` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `seller_profile_id` BIGINT UNSIGNED NOT NULL,
    `category_id` BIGINT UNSIGNED NOT NULL,
    `title` VARCHAR(150) COLLATE utf8mb4_unicode_ci NOT NULL,
    `description` TEXT COLLATE utf8mb4_unicode_ci NOT NULL,
    `price` DECIMAL(10, 2) NOT NULL,
    `previous_price` DECIMAL(10, 2) DEFAULT NULL,
    `condition` ENUM(
        'NEW',
        'LIKE_NEW',
        'GOOD',
        'USED',
        'WORN'
    ) COLLATE utf8mb4_unicode_ci NOT NULL,
    `status` ENUM(
        'DRAFT',
        'ACTIVE',
        'RESERVED',
        'SOLD',
        'EXPIRED',
        'REMOVED'
    ) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'DRAFT',
    `negotiable` TINYINT(1) NOT NULL DEFAULT 0,
    `published_at` DATETIME DEFAULT NULL,
    `expires_at` DATETIME DEFAULT NULL,
    `reserved_until` DATETIME DEFAULT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_ads_seller_profile` (`seller_profile_id`),
    KEY `idx_ads_category` (`category_id`),
    CONSTRAINT `fk_ads_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`),
    CONSTRAINT `fk_ads_seller_profile` FOREIGN KEY (`seller_profile_id`) REFERENCES `seller_profiles` (`id`),
    CONSTRAINT `chk_ads_previous_price` CHECK (
        `previous_price` IS NULL
        OR `previous_price` >= 0
    ),
    CONSTRAINT `chk_ads_price` CHECK (`price` >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `ad_images` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `ad_id` BIGINT UNSIGNED NOT NULL,
    `image_url` VARCHAR(500) COLLATE utf8mb4_unicode_ci NOT NULL,
    `sort_order` INT UNSIGNED NOT NULL DEFAULT 0,
    `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
    `primary_ad_id` BIGINT UNSIGNED GENERATED ALWAYS AS (
        CASE
            WHEN `is_primary` = 1 THEN `ad_id`
            ELSE NULL
        END
    ) STORED,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_ad_images_ad_id` (`ad_id`),
    UNIQUE KEY `uq_ad_images_one_primary_per_ad` (`primary_ad_id`),
    CONSTRAINT `fk_ad_images_ad` FOREIGN KEY (`ad_id`) REFERENCES `ads` (`id`) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `favorites` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `ad_id` BIGINT UNSIGNED NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_favorites_user_ad` (`user_id`, `ad_id`),
    KEY `idx_favorites_ad_id` (`ad_id`),
    CONSTRAINT `fk_favorites_ad` FOREIGN KEY (`ad_id`) REFERENCES `ads` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_favorites_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `conversations` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `ad_id` BIGINT UNSIGNED NOT NULL,
    `buyer_id` BIGINT UNSIGNED NOT NULL,
    `seller_id` BIGINT UNSIGNED NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_conversation_ad_buyer` (`ad_id`, `buyer_id`),
    KEY `idx_conversations_buyer` (`buyer_id`),
    KEY `idx_conversations_seller` (`seller_id`),
    CONSTRAINT `fk_conversations_ad` FOREIGN KEY (`ad_id`) REFERENCES `ads` (`id`),
    CONSTRAINT `fk_conversations_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`),
    CONSTRAINT `fk_conversations_seller` FOREIGN KEY (`seller_id`) REFERENCES `users` (`id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `messages` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `conversation_id` BIGINT UNSIGNED NOT NULL,
    `sender_id` BIGINT UNSIGNED NOT NULL,
    `content` TEXT COLLATE utf8mb4_unicode_ci NOT NULL,
    `read_at` DATETIME DEFAULT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_messages_sender` (`sender_id`),
    KEY `idx_messages_conversation_created` (
        `conversation_id`,
        `created_at`
    ),
    CONSTRAINT `fk_messages_conversation` FOREIGN KEY (`conversation_id`) REFERENCES `conversations` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_messages_sender` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `orders` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `buyer_id` BIGINT UNSIGNED NOT NULL,
    `seller_profile_id` BIGINT UNSIGNED NOT NULL,
    `status` ENUM(
        'PENDING',
        'PAID',
        'PROCESSING',
        'SHIPPED',
        'DELIVERED',
        'CANCELLED',
        'REFUNDED'
    ) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
    `product_total` DECIMAL(10, 2) NOT NULL,
    `shipping_cost` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `total_amount` DECIMAL(10, 2) NOT NULL,
    `shipping_name` VARCHAR(150) COLLATE utf8mb4_unicode_ci NOT NULL,
    `shipping_address` VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,
    `shipping_postal_code` VARCHAR(20) COLLATE utf8mb4_unicode_ci NOT NULL,
    `shipping_city` VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_orders_buyer` (`buyer_id`),
    KEY `idx_orders_seller_profile` (`seller_profile_id`),
    CONSTRAINT `fk_orders_buyer` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`id`),
    CONSTRAINT `fk_orders_seller_profile` FOREIGN KEY (`seller_profile_id`) REFERENCES `seller_profiles` (`id`),
    CONSTRAINT `chk_orders_product_total` CHECK (`product_total` >= 0),
    CONSTRAINT `chk_orders_shipping_cost` CHECK (`shipping_cost` >= 0),
    CONSTRAINT `chk_orders_total_amount` CHECK (`total_amount` >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `order_items` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT UNSIGNED NOT NULL,
    `ad_id` BIGINT UNSIGNED NOT NULL,
    `price_at_purchase` DECIMAL(10, 2) NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_order_items_order` (`order_id`),
    KEY `idx_order_items_ad_id` (`ad_id`),
    CONSTRAINT `fk_order_items_ad` FOREIGN KEY (`ad_id`) REFERENCES `ads` (`id`),
    CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
    CONSTRAINT `chk_order_items_price` CHECK (`price_at_purchase` >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `payments` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT UNSIGNED NOT NULL,
    `provider` VARCHAR(50) COLLATE utf8mb4_unicode_ci NOT NULL,
    `provider_payment_id` VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    `amount` DECIMAL(10, 2) NOT NULL,
    `status` ENUM(
        'PENDING',
        'PROCESSING',
        'SUCCEEDED',
        'FAILED',
        'REFUNDED'
    ) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
    `paid_at` DATETIME DEFAULT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_payments_provider_payment_id` (`provider_payment_id`),
    KEY `idx_payments_order` (`order_id`),
    CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
    CONSTRAINT `chk_payments_amount` CHECK (`amount` >= 0)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `shipments` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT UNSIGNED NOT NULL,
    `carrier` VARCHAR(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    `tracking_number` VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    `shipping_label_url` VARCHAR(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
    `status` ENUM(
        'PENDING',
        'LABEL_CREATED',
        'SHIPPED',
        'IN_TRANSIT',
        'DELIVERED',
        'FAILED',
        'RETURNED'
    ) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
    `shipped_at` DATETIME DEFAULT NULL,
    `delivered_at` DATETIME DEFAULT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_shipments_order` (`order_id`),
    KEY `idx_shipments_tracking` (`tracking_number`),
    CONSTRAINT `fk_shipments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `reviews` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `order_id` BIGINT UNSIGNED NOT NULL,
    `reviewer_id` BIGINT UNSIGNED NOT NULL,
    `seller_profile_id` BIGINT UNSIGNED NOT NULL,
    `rating` TINYINT UNSIGNED NOT NULL,
    `comment` TEXT COLLATE utf8mb4_unicode_ci,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_reviews_order` (`order_id`),
    KEY `idx_reviews_reviewer` (`reviewer_id`),
    KEY `idx_reviews_seller` (`seller_profile_id`),
    CONSTRAINT `fk_reviews_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
    CONSTRAINT `fk_reviews_reviewer` FOREIGN KEY (`reviewer_id`) REFERENCES `users` (`id`),
    CONSTRAINT `fk_reviews_seller` FOREIGN KEY (`seller_profile_id`) REFERENCES `seller_profiles` (`id`),
    CONSTRAINT `chk_reviews_rating` CHECK (`rating` BETWEEN 1 AND 5)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

CREATE TABLE `reports` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `reporter_id` BIGINT UNSIGNED NOT NULL,
    `ad_id` BIGINT UNSIGNED DEFAULT NULL,
    `message_id` BIGINT UNSIGNED DEFAULT NULL,
    `reason` ENUM(
        'FRAUD',
        'INAPPROPRIATE',
        'SPAM',
        'COUNTERFEIT',
        'OTHER'
    ) COLLATE utf8mb4_unicode_ci NOT NULL,
    `description` TEXT COLLATE utf8mb4_unicode_ci,
    `status` ENUM(
        'PENDING',
        'UNDER_REVIEW',
        'RESOLVED',
        'REJECTED'
    ) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_reports_reporter` (`reporter_id`),
    KEY `idx_reports_ad` (`ad_id`),
    KEY `idx_reports_message` (`message_id`),
    KEY `idx_reports_status` (`status`),
    CONSTRAINT `fk_reports_ad` FOREIGN KEY (`ad_id`) REFERENCES `ads` (`id`),
    CONSTRAINT `fk_reports_message` FOREIGN KEY (`message_id`) REFERENCES `messages` (`id`),
    CONSTRAINT `fk_reports_reporter` FOREIGN KEY (`reporter_id`) REFERENCES `users` (`id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- target_user_id gör det möjligt att dokumentera vem som blir föremål för en användaråtgärd.
CREATE TABLE `moderation_actions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `moderator_id` BIGINT UNSIGNED NOT NULL,
    `report_id` BIGINT UNSIGNED DEFAULT NULL,
    `ad_id` BIGINT UNSIGNED DEFAULT NULL,
    `target_user_id` BIGINT UNSIGNED DEFAULT NULL,
    `action` ENUM(
        'WARNING',
        'HIDE_AD',
        'REMOVE_AD',
        'SUSPEND_USER',
        'BAN_USER',
        'DISMISS_REPORT'
    ) COLLATE utf8mb4_unicode_ci NOT NULL,
    `reason` TEXT COLLATE utf8mb4_unicode_ci,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (`id`),
    KEY `idx_moderation_moderator` (`moderator_id`),
    KEY `idx_moderation_report` (`report_id`),
    KEY `idx_moderation_ad` (`ad_id`),
    KEY `idx_moderation_target_user` (`target_user_id`),
    CONSTRAINT `fk_moderation_ad` FOREIGN KEY (`ad_id`) REFERENCES `ads` (`id`),
    CONSTRAINT `fk_moderation_target_user` FOREIGN KEY (`target_user_id`) REFERENCES `users` (`id`),
    CONSTRAINT `fk_moderation_moderator` FOREIGN KEY (`moderator_id`) REFERENCES `users` (`id`),
    CONSTRAINT `fk_moderation_report` FOREIGN KEY (`report_id`) REFERENCES `reports` (`id`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- Max fem bilder per annons. Triggern låser annonsraden så att samtidiga
-- uppladdningar till samma annons inte kan passera kontrollen parallellt.
DELIMITER $$

CREATE TRIGGER `trg_ad_images_max_five_insert`
BEFORE INSERT ON `ad_images`
FOR EACH ROW
BEGIN
    DECLARE v_ad_id BIGINT UNSIGNED;
    DECLARE v_image_count INT UNSIGNED;

    SELECT `id`
    INTO v_ad_id
    FROM `ads`
    WHERE `id` = NEW.`ad_id`
    FOR UPDATE;

    SELECT COUNT(*)
    INTO v_image_count
    FROM `ad_images`
    WHERE `ad_id` = NEW.`ad_id`;

    IF v_image_count >= 5 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'En annons får ha högst fem bilder.';
    END IF;
END$$

CREATE TRIGGER `trg_ad_images_max_five_update`
BEFORE UPDATE ON `ad_images`
FOR EACH ROW
BEGIN
    DECLARE v_ad_id BIGINT UNSIGNED;
    DECLARE v_image_count INT UNSIGNED;

    IF NEW.`ad_id` <> OLD.`ad_id` THEN
        SELECT `id`
        INTO v_ad_id
        FROM `ads`
        WHERE `id` = NEW.`ad_id`
        FOR UPDATE;

        SELECT COUNT(*)
        INTO v_image_count
        FROM `ad_images`
        WHERE `ad_id` = NEW.`ad_id`
          AND `id` <> OLD.`id`;

        IF v_image_count >= 5 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'En annons får ha högst fem bilder.';
        END IF;
    END IF;
END$$

DELIMITER;