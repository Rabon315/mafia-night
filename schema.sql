-- phpMyAdmin: create database "mafia" (utf8mb4_general_ci), then import this file
CREATE TABLE IF NOT EXISTS users (name VARCHAR(16) PRIMARY KEY, pass VARCHAR(255) NOT NULL, token VARCHAR(64), xp INT NOT NULL DEFAULT 0, wins INT NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS rooms (code VARCHAR(6) PRIMARY KEY, public INT NOT NULL, state TEXT NOT NULL, updated INT NOT NULL);
