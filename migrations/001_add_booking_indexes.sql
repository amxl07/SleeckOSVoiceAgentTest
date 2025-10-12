-- Migration: Add indexes to bookings table for performance optimization
-- Created: 2025-10-04
-- Purpose: Improve query performance for time slot availability checks and user lookups

-- Index on meeting_time: Speeds up availability queries (getBookingsByDate, getAvailableTimeSlots)
-- Expected improvement: 10-100x faster for date range queries
CREATE INDEX IF NOT EXISTS meeting_time_idx ON bookings(meeting_time);

-- Index on email: Speeds up user booking history lookups
-- Expected improvement: Fast O(log n) lookup instead of full table scan
CREATE INDEX IF NOT EXISTS email_idx ON bookings(email);

-- Index on booking_time: Speeds up recent bookings queries and analytics
-- Expected improvement: Fast sorting and filtering by booking creation time
CREATE INDEX IF NOT EXISTS booking_time_idx ON bookings(booking_time);

-- Composite index on meeting_time and email for common query pattern
-- Optimizes queries that filter by date AND check specific user bookings
CREATE INDEX IF NOT EXISTS meeting_time_email_idx ON bookings(meeting_time, email);
