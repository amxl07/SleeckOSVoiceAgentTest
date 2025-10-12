import { Pool } from '@neondatabase/serverless';

async function verifyDatabase() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  try {
    console.log('🔍 Checking database connection...');
    console.log(`📍 Database URL: ${process.env.DATABASE_URL?.split('@')[1]?.split('?')[0]}`);

    // Test connection
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Database connected successfully!');
    console.log(`⏰ Server time: ${result.rows[0].now}\n`);

    // List all tables
    console.log('📊 Tables in database:');
    const tables = await pool.query(`
      SELECT table_name, table_type
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    if (tables.rows.length === 0) {
      console.log('❌ No tables found! Database is empty.\n');
    } else {
      console.table(tables.rows);
    }

    // Check for bookings table specifically
    const bookingsCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'bookings'
      );
    `);

    if (bookingsCheck.rows[0].exists) {
      console.log('✅ Bookings table exists');

      // Get bookings table structure
      const columns = await pool.query(`
        SELECT
          column_name,
          data_type,
          is_nullable,
          column_default
        FROM information_schema.columns
        WHERE table_name = 'bookings'
        ORDER BY ordinal_position;
      `);

      console.log('\n📋 Bookings table structure:');
      console.table(columns.rows);

      // Get constraints
      const constraints = await pool.query(`
        SELECT
          constraint_name,
          constraint_type
        FROM information_schema.table_constraints
        WHERE table_name = 'bookings'
        ORDER BY constraint_name;
      `);

      console.log('\n🔒 Constraints:');
      console.table(constraints.rows);

      // Count bookings
      const count = await pool.query('SELECT COUNT(*) FROM bookings');
      console.log(`\n📈 Total bookings: ${count.rows[0].count}`);

    } else {
      console.log('❌ Bookings table does NOT exist');
      console.log('\n💡 Run this to create tables:');
      console.log('   npx drizzle-kit push');
    }

  } catch (error) {
    console.error('❌ Database error:', error);
    if (error instanceof Error) {
      console.error('Error details:', error.message);
    }
  } finally {
    await pool.end();
  }
}

verifyDatabase();
