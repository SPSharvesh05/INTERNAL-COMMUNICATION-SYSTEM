
-- MySQL Schema for SPSConnect
-- Generated from SQLite database export

CREATE DATABASE IF NOT EXISTS orgconnect;
USE orgconnect;

-- Drop tables if they exist (for clean migration)
DROP TABLE IF EXISTS Messages;
DROP TABLE IF EXISTS Channels;
DROP TABLE IF EXISTS Users;

-- Users table
CREATE TABLE Users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'dept_head', 'user') DEFAULT 'user',
    department VARCHAR(255),
    public_key TEXT,
    secret_key TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Channels table
CREATE TABLE Channels (
    channel_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    department VARCHAR(255) NOT NULL,
    created_by INT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Messages table
CREATE TABLE Messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sender_id INT NOT NULL,
    receiver_id INT,
    channel_id INT,
    content TEXT,
    encrypted BOOLEAN DEFAULT TRUE,
    attachment_url VARCHAR(255),
    type ENUM('text', 'file') DEFAULT 'text',
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    isDeleted BOOLEAN DEFAULT FALSE
);

-- Add foreign key constraints
ALTER TABLE Channels ADD CONSTRAINT fk_channels_created_by FOREIGN KEY (created_by) REFERENCES Users(id);
ALTER TABLE Messages ADD CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES Users(id);
ALTER TABLE Messages ADD CONSTRAINT fk_messages_receiver FOREIGN KEY (receiver_id) REFERENCES Users(id);
ALTER TABLE Messages ADD CONSTRAINT fk_messages_channel FOREIGN KEY (channel_id) REFERENCES Channels(channel_id);
