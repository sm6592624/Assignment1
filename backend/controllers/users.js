const axios = require('axios');
const db = require('../db');

// Ensure the users table exists. This is safe to call repeatedly.
async function ensureUsersTable() {
  const sql = `
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      uuid VARCHAR(100) NOT NULL UNIQUE,
      name VARCHAR(255),
      email VARCHAR(255),
      city VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;
  `;
  await db.query(sql);
}

// Fetch users from the public API and insert until we have 1000 rows in the table.
// This endpoint is intended for initial seeding only.
exports.fetchAndInsert = async (req, res) => {
  try {
    await ensureUsersTable();

    const TARGET = 1000;
    const [[countRow]] = await db.query('SELECT COUNT(*) as cnt FROM users');
    let currentCount = countRow ? countRow.cnt : 0;

    while (currentCount < TARGET) {
      const batch = Math.min(50, TARGET - currentCount);
      const response = await axios.get(`https://randomuser.me/api/?results=${batch}`);
      const fetched = response.data && response.data.results ? response.data.results : [];

      const conn = await db.getConnection();
      try {
        await conn.beginTransaction();
        for (const person of fetched) {
          const uuid = person.login && person.login.uuid ? person.login.uuid : null;
          if (!uuid) continue; // skip malformed

          const fullName = `${person.name.first} ${person.name.last}`;
          const email = person.email || null;
          const city = person.location && person.location.city ? person.location.city : null;

          // Ignore duplicate UUIDs (unique constraint) and continue
          await conn.query(
            'INSERT IGNORE INTO users (uuid, name, email, city) VALUES (?, ?, ?, ?)',
            [uuid, fullName, email, city]
          );
        }
        await conn.commit();
      } catch (error) {
        await conn.rollback();
        // log and propagate to be handled by outer catch
        console.error('Error inserting batch:', error.message || error);
        throw error;
      } finally {
        conn.release();
      }

      const [[newCountRow]] = await db.query('SELECT COUNT(*) as cnt FROM users');
      currentCount = newCountRow ? newCountRow.cnt : currentCount;
    }

    return res.json({ inserted_total: TARGET });
  } catch (err) {
    console.error('fetchAndInsert failed:', err.message || err);
    return res.status(500).json({ error: 'Failed to fetch and insert users' });
  }
};

// List users with simple server-side pagination and optional filters.
exports.listUsers = async (req, res) => {
  try {
    await ensureUsersTable();

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const perPage = Math.max(1, Math.min(100, parseInt(req.query.perPage, 10) || 25));
    const offset = (page - 1) * perPage;

    const whereClauses = [];
    const params = [];

    if (req.query.name) {
      whereClauses.push('name LIKE ?');
      params.push(`%${req.query.name}%`);
    }
    if (req.query.email) {
      whereClauses.push('email LIKE ?');
      params.push(`%${req.query.email}%`);
    }
    if (req.query.city) {
      whereClauses.push('city LIKE ?');
      params.push(`%${req.query.city}%`);
    }

    const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const [[totalRow]] = await db.query(`SELECT COUNT(*) as cnt FROM users ${whereSql}`, params);
    const total = totalRow ? totalRow.cnt : 0;

    const [rows] = await db.query(
      `SELECT uuid, name, email, city FROM users ${whereSql} ORDER BY id LIMIT ? OFFSET ?`,
      [...params, perPage, offset]
    );

    return res.json({ data: rows, page, perPage, total });
  } catch (err) {
    console.error('listUsers failed:', err.message || err);
    return res.status(500).json({ error: 'Failed to list users' });
  }
};

// Update a user's name/email/city by uuid.
exports.updateUser = async (req, res) => {
  try {
    const uuid = req.params.uuid;
    if (!uuid) return res.status(400).json({ error: 'Missing uuid in request' });

    const { name, email, city } = req.body || {};
    const sets = [];
    const params = [];

    if (name !== undefined) { sets.push('name = ?'); params.push(name); }
    if (email !== undefined) { sets.push('email = ?'); params.push(email); }
    if (city !== undefined) { sets.push('city = ?'); params.push(city); }

    if (!sets.length) return res.status(400).json({ error: 'No updatable fields provided' });

    params.push(uuid);
    const sql = `UPDATE users SET ${sets.join(', ')} WHERE uuid = ?`;
    const [result] = await db.query(sql, params);

    if (!result || result.affectedRows === 0) return res.status(404).json({ error: 'User not found' });

    return res.json({ success: true });
  } catch (err) {
    console.error('updateUser failed:', err.message || err);
    return res.status(500).json({ error: 'Failed to update user' });
  }
};
