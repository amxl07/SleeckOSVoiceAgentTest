-- Migration: Add timezone support and prevent double-bookings
-- Created: 2025-10-04
-- Purpose: Add timezone column and unique constraint for meeting_time

-- Add timezone column to bookings table (default to UTC)
ALTER TABLE bookings
ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'UTC';

-- Convert existing timestamp columns to timestamp with timezone
ALTER TABLE bookings
ALTER COLUMN meeting_time TYPE TIMESTAMP WITH TIME ZONE;

ALTER TABLE bookings
ALTER COLUMN booking_time TYPE TIMESTAMP WITH TIME ZONE;

-- Add unique constraint to prevent double-booking at the same time
-- This ensures no two bookings can have the exact same meeting_time
ALTER TABLE bookings
ADD CONSTRAINT unique_meeting_time UNIQUE (meeting_time);

-- Add comment to explain the constraint
COMMENT ON CONSTRAINT unique_meeting_time ON bookings IS
'Prevents double-booking by ensuring each meeting_time is unique';

-- Verify changes
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM
    information_schema.columns
WHERE
    table_name = 'bookings'
ORDER BY
    ordinal_position;

-- Verify constraints
SELECT
    constraint_name,
    constraint_type
FROM
    information_schema.table_constraints
WHERE
    table_name = 'bookings'
ORDER BY
    constraint_name;
