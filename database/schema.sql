-- AllDay Movers MySQL 8.0 Database Schema
-- Create database (optional, adjust name as needed):
-- CREATE DATABASE IF NOT EXISTS alldaymovers CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE alldaymovers;

CREATE TABLE IF NOT EXISTS inquiries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  form_type VARCHAR(150) NOT NULL DEFAULT 'Website Inquiry',
  full_name VARCHAR(200) NULL,
  company_name VARCHAR(200) NULL,
  phone VARCHAR(64) NULL,
  email VARCHAR(255) NULL,
  service VARCHAR(200) NULL,
  moving_from VARCHAR(255) NULL,
  moving_to VARCHAR(255) NULL,
  move_date VARCHAR(64) NULL,
  message TEXT NULL,
  page_url VARCHAR(500) NULL,
  extra_fields JSON NULL,
  email_sent TINYINT(1) NOT NULL DEFAULT 0,
  email_message_id VARCHAR(255) NULL,
  email_error TEXT NULL,
  status ENUM('new', 'contacted', 'quoted', 'booked', 'archived') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_inquiries_status (status),
  INDEX idx_inquiries_created_at (created_at),
  INDEX idx_inquiries_phone (phone),
  INDEX idx_inquiries_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(255) NOT NULL,
  route VARCHAR(500) NOT NULL,
  url VARCHAR(500) NOT NULL,
  page_type VARCHAR(64) NOT NULL,
  title VARCHAR(500) NOT NULL,
  description TEXT NULL,
  canonical VARCHAR(500) NULL,
  h1 VARCHAR(500) NULL,
  main_id VARCHAR(128) NULL,
  main_class VARCHAR(255) NULL,
  is_main_wrapper TINYINT(1) NOT NULL DEFAULT 1,
  seo_json JSON NOT NULL,
  stylesheets_json JSON NOT NULL,
  scripts_json JSON NOT NULL,
  inline_styles_json JSON NOT NULL,
  inline_scripts_json JSON NOT NULL,
  body_html LONGTEXT NOT NULL,
  lastmod VARCHAR(32) NULL,
  priority DECIMAL(3,2) NULL DEFAULT 0.80,
  changefreq VARCHAR(32) NULL DEFAULT 'weekly',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pages_slug (slug),
  INDEX idx_pages_route (route(255)),
  INDEX idx_pages_type (page_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS locations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(255) NOT NULL,
  route VARCHAR(500) NOT NULL,
  city VARCHAR(150) NOT NULL,
  is_long_distance TINYINT(1) NOT NULL DEFAULT 0,
  h1 VARCHAR(500) NULL,
  description TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_locations_slug (slug),
  INDEX idx_locations_city (city)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blog_posts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(255) NOT NULL,
  route VARCHAR(500) NOT NULL,
  title VARCHAR(500) NOT NULL,
  seo_title VARCHAR(500) NULL,
  description TEXT NULL,
  featured_image VARCHAR(500) NULL,
  excerpt TEXT NULL,
  category VARCHAR(150) NULL DEFAULT 'Moving Guides',
  read_time VARCHAR(64) NULL DEFAULT '4 min read',
  content_html LONGTEXT NULL,
  lastmod VARCHAR(32) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_blog_posts_slug (slug),
  INDEX idx_blog_posts_lastmod (lastmod)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(128) NOT NULL,
  setting_value LONGTEXT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS faqs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  question VARCHAR(500) NOT NULL,
  answer TEXT NOT NULL,
  category VARCHAR(120) NOT NULL DEFAULT 'General',
  sort_order INT NOT NULL DEFAULT 0,
  show_on_home TINYINT(1) NOT NULL DEFAULT 1,
  show_on_faq_page TINYINT(1) NOT NULL DEFAULT 1,
  show_on_other_pages TINYINT(1) NOT NULL DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_faqs_order (sort_order, id),
  INDEX idx_faqs_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
