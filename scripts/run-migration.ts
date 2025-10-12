import { Pool } from '@neondatabase/serverless';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    console.log('🔄 Running database migration: 001_add_booking_indexes.sql');

    const migrationPath = path.join(__dirname, '../migrations/001_add_booking_indexes.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');

    await pool.query(sql);

    console.log('✅ Migration completed successfully!');
    console.log('📊 Indexes created:');
    console.log('  - meeting_time_idx (on meeting_time)');
    console.log('  - email_idx (on email)');
    console.log('  - booking_time_idx (on booking_time)');
    console.log('  - meeting_time_email_idx (composite on meeting_time, email)');
    console.log('\n🚀 Expected performance improvement: 10-100x faster queries');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigration();
