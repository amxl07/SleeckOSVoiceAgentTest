# Database Migrations

This directory contains SQL migration files for the database schema.

## How to Apply Migrations

### Option 1: Using Drizzle Kit (Recommended)

```bash
# Install drizzle-kit if not already installed
npm install -D drizzle-kit

# Generate migration
npx drizzle-kit generate:pg

# Push migration to database
npx drizzle-kit push:pg
```

### Option 2: Manual SQL Execution

Connect to your Neon PostgreSQL database and run the SQL files in order:

```bash
# Using psql
psql $DATABASE_URL -f migrations/001_add_booking_indexes.sql

# Or using Neon SQL Editor
# Copy and paste the SQL content into Neon's SQL editor
```

### Option 3: Using Node.js Script

```javascript
import { Pool } from '@neondatabase/serverless';
import fs from 'fs';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const sql = fs.readFileSync('./migrations/001_add_booking_indexes.sql', 'utf8');
await pool.query(sql);
```

## Migration Files

- `001_add_booking_indexes.sql` - Adds performance indexes to bookings table
  - `meeting_time_idx`: Optimizes availability queries
  - `email_idx`: Optimizes user lookup queries
  - `booking_time_idx`: Optimizes recent bookings queries
  - `meeting_time_email_idx`: Composite index for combined queries

## Expected Performance Impact

**Before Indexes:**
- Time slot availability query: ~100-500ms (full table scan)
- Email lookup: ~50-200ms (full table scan)

**After Indexes:**
- Time slot availability query: ~5-20ms (index scan)
- Email lookup: ~2-10ms (index lookup)

**Improvement: 10-100x faster queries**
