import 'dotenv/config';
import pg = require('pg');
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/* 
  A pool is a system that reuses connections between frontend and backend 
*/
const pool = new pg.Pool({
    // When DATABASE_URL is absent, pg uses the PG* environment variables.
    connectionString: process.env.DATABASE_URL,
    // Maximum number of clients in the pool
    max: 10,
    connectionTimeoutMillis: 5000,
});

pool.on('error', (error) => {
  console.error('Pool Error', error);
});

async function connectDatabase(): Promise<void> {
  try {
    const migrations = await Promise.all(['001_workflow_tests.sql', '002_test_integration.sql']
      .map(file => readFile(join(__dirname, 'migrations', file), 'utf8')));
    const connection = await pool.connect();
    try {
      await connection.query('BEGIN');
      await connection.query('SELECT pg_advisory_xact_lock(58440291)');
      for (const migration of migrations) await connection.query(migration);
      await connection.query('COMMIT');
    } catch (error) {
      await connection.query('ROLLBACK');
      throw error;
    } finally {
      connection.release();
    }
    console.log("PostgreSQL connected successfully");
  } catch (error) {
    console.error("Database connection failed:", error);
    throw error;
  }
}

export = { pool, connectDatabase };
