-- Initialize Voice Agent Database Schema
-- Run this in Neon SQL Editor after creating your database

-- Enable UUID generation (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Drop existing tables if they exist (CAUTION: This will delete data!)
-- Uncomment the following lines if you want to start fresh:
-- DROP TABLE IF EXISTS bookings CASCADE;
-- DROP TABLE IF EXISTS users CASCADE;

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL
);

-- Create bookings table
CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  meeting_time TIMESTAMP NOT NULL,
  booking_time TIMESTAMP NOT NULL DEFAULT now()
);

-- Create performance indexes on bookings table
CREATE INDEX IF NOT EXISTS meeting_time_idx ON bookings(meeting_time);
CREATE INDEX IF NOT EXISTS email_idx ON bookings(email);
CREATE INDEX IF NOT EXISTS booking_time_idx ON bookings(booking_time);
CREATE INDEX IF NOT EXISTS meeting_time_email_idx ON bookings(meeting_time, email);

-- Verify tables were created
SELECT
  table_name,
  table_type
FROM
  information_schema.tables
WHERE
  table_schema = 'public'
ORDER BY
  table_name;

-- Verify indexes were created
SELECT
    indexname,
    indexdef
FROM
    pg_indexes
WHERE
    schemaname = 'public'
    AND tablename = 'bookings'
ORDER BY
    indexname;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Database schema initialized successfully!';
  RAISE NOTICE '📊 Tables created: users, bookings';
  RAISE NOTICE '🚀 Indexes created: 4 indexes on bookings table';
END $$;
