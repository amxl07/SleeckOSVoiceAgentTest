# Neon Database Setup Guide

This guide will help you create a new Neon database and integrate it with your voice agent application.

## Step 1: Create Neon Account & Database

### 1.1 Sign up for Neon
1. Go to https://neon.tech
2. Click "Sign Up" and create an account (free tier available)
3. Verify your email

### 1.2 Create a New Project
1. Once logged in, click **"New Project"**
2. Fill in the details:
   - **Project Name**: `SleeckVoice` (or your preferred name)
   - **Database Name**: `voice_agent_db`
   - **Region**: Choose closest to your users (e.g., `US East (N. Virginia)`)
   - **PostgreSQL Version**: Latest (15+)
3. Click **"Create Project"**

### 1.3 Get Connection String
After creating the project, you'll see the connection details:

```
Connection String (will look like this):
postgresql://[username]:[password]@[endpoint].neon.tech/[database]?sslmode=require
```

**Example:**
```
postgresql://alex:AbC123XyZ@ep-cool-project-123456.us-east-1.aws.neon.tech/voice_agent_db?sslmode=require
```

## Step 2: Update .env File

1. Open your `.env` file in the project root
2. Replace the `DATABASE_URL` with your new Neon connection string:

```env
DATABASE_URL="postgresql://[your-username]:[your-password]@[your-endpoint].neon.tech/[your-database]?sslmode=require"
```

3. Also update these individual fields (optional, for compatibility):
```env
PGDATABASE="voice_agent_db"
PGHOST="[your-endpoint].neon.tech"
PGPORT="5432"
PGUSER="[your-username]"
PGPASSWORD="[your-password]"
```

## Step 3: Initialize Database Schema

Run these commands to set up your database tables and indexes:

### Option A: Using Drizzle Kit (Recommended)

```bash
# Generate migration files
npx drizzle-kit generate:pg

# Push schema to database (creates tables + indexes)
npx drizzle-kit push:pg
```

### Option B: Manual SQL (via Neon Console)

1. Go to your Neon project dashboard
2. Click on **"SQL Editor"** in the left sidebar
3. Copy and paste this SQL:

```sql
-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL
);

-- Create bookings table with indexes
CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  meeting_time TIMESTAMP NOT NULL,
  booking_time TIMESTAMP NOT NULL DEFAULT now()
);

-- Create performance indexes
CREATE INDEX IF NOT EXISTS meeting_time_idx ON bookings(meeting_time);
CREATE INDEX IF NOT EXISTS email_idx ON bookings(email);
CREATE INDEX IF NOT EXISTS booking_time_idx ON bookings(booking_time);
CREATE INDEX IF NOT EXISTS meeting_time_email_idx ON bookings(meeting_time, email);
```

4. Click **"Run"** to execute

## Step 4: Verify Connection

Test the database connection:

```bash
# Start the development server
npm run dev
```

Look for these logs:
```
✅ Database connected successfully
✅ TTS cache pre-generated: X phrases in Xms
🔄 Pre-generating TTS cache...
```

If you see errors, check:
- ✅ Connection string is correct in `.env`
- ✅ Neon endpoint is enabled (not suspended)
- ✅ Firewall allows connections
- ✅ `.env` file is in the project root

## Step 5: Seed Sample Data (Optional)

Add test bookings to verify everything works:

```sql
INSERT INTO bookings (name, email, meeting_time) VALUES
  ('John Doe', 'john@example.com', '2025-10-05 14:00:00'),
  ('Jane Smith', 'jane@example.com', '2025-10-05 15:30:00'),
  ('Bob Johnson', 'bob@example.com', '2025-10-06 10:00:00');
```

## Troubleshooting

### Error: "The endpoint has been disabled"
**Solution:**
1. Go to Neon console
2. Click on your project
3. Click **"Enable"** on the suspended compute endpoint
4. Wait 10-30 seconds
5. Retry connection

### Error: "Connection timeout"
**Solution:**
1. Check your internet connection
2. Verify the endpoint URL is correct
3. Try enabling "Auto-suspend" in Neon settings

### Error: "Authentication failed"
**Solution:**
1. Double-check username and password in connection string
2. Reset password in Neon console if needed
3. Make sure there are no extra spaces in `.env`

## Neon Features You Should Know

### Auto-Suspend (Cost Saving)
- Free tier suspends after 5 minutes of inactivity
- Wakes up automatically on first query (~500ms delay)
- Configure in: Project Settings → Compute

### Branching (Development)
- Create database branches for testing
- Like Git branches but for your database
- Use: `main` for production, `dev` for testing

### Connection Pooling
- Neon provides built-in connection pooling
- Use `?pooled=true` in connection string for serverless
- Example: `postgresql://...?sslmode=require&pooled=true`

## Next Steps

After setup:
1. ✅ Test voice agent booking flow
2. ✅ Monitor database usage in Neon dashboard
3. ✅ Set up backups (automatic in paid plans)
4. ✅ Consider upgrading if you exceed free tier limits

## Free Tier Limits

- **Storage:** 0.5 GB
- **Compute Hours:** 300 hours/month (5 hours/day)
- **Branches:** Unlimited
- **Projects:** 1 project

For production use, consider the **Pro plan** ($19/month):
- 10 GB storage included
- Unlimited compute hours
- Better performance
- Point-in-time restore

---

Need help? Check:
- Neon Docs: https://neon.tech/docs
- Drizzle Docs: https://orm.drizzle.team/docs/overview
- Your logs: Check terminal output for detailed errors
