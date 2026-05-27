import pool from './index';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const seedDb = async () => {
  const client = await pool.connect();
  try {

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@company.com';
    const adminPassHash = process.env.ADMIN_PASSWORD_HASH || '$2a$10$vI8aWBnW3fID.ZQ4/zo1G.q1lRps.9cGLcZEiGDMVr5yUP1KUOYTa';

    const adminCheck = await client.query('SELECT * FROM users WHERE email = $1', [adminEmail]);
    if (adminCheck.rows.length === 0) {
      await client.query(
        'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)',
        ['System Admin', adminEmail, adminPassHash, 'admin']
      );
      console.log(`Secured Admin Account Provisioned: ${adminEmail}`);
    } else {
      console.log(`Admin account ${adminEmail} already secured.`);
    }

    console.log('Real-time database prepared. No dummy incidents or events populated.');
  } catch (error) {
    console.error('Error ensuring admin user exists:', error);
  } finally {
    client.release();
    pool.end();
  }
};

seedDb();
