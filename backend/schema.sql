-- phpMyAdmin: use the existing database "mafia-night"; do not drop existing tables
CREATE TABLE IF NOT EXISTS users (name VARCHAR(16) PRIMARY KEY, pass VARCHAR(255) NOT NULL, token VARCHAR(64), xp INT NOT NULL DEFAULT 0, wins INT NOT NULL DEFAULT 0, avatar TEXT NULL, photo TEXT NULL, profile VARCHAR(24) NULL, email VARCHAR(254) NULL);
CREATE TABLE IF NOT EXISTS rooms (code VARCHAR(6) PRIMARY KEY, public INT NOT NULL, state TEXT NOT NULL, updated INT NOT NULL);
CREATE TABLE IF NOT EXISTS admin_sessions (th VARCHAR(64) PRIMARY KEY, exp INT NOT NULL);
CREATE TABLE IF NOT EXISTS admin_attempts (ip VARCHAR(45) NOT NULL, ts INT NOT NULL);

