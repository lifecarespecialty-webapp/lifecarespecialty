const express = require('express');
const router = express.Router();
const pool = require('../db');
const bcrypt = require('bcrypt');
const { authenticateToken, requireRole } = require('../authMiddleware');
const SALT_ROUNDS = 10;

// CREATE practice
router.post('/create-practice', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    let { practice_name, preferred_pharmacy, address, phone_number } = req.body;

    if (preferred_pharmacy === '' || preferred_pharmacy === null) {
      preferred_pharmacy = null;
    } else {
      preferred_pharmacy = parseInt(preferred_pharmacy);
      if (isNaN(preferred_pharmacy)) {
        return res.status(400).json({ error: 'Invalid preferred_pharmacy ID' });
      }
    }

    const result = await pool.query(
      `INSERT INTO practices (practice_name, preferred_pharmacy, address, phone_number)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [practice_name, preferred_pharmacy, address, phone_number]
    );

    res.json({ message: 'Practice created', practiceId: result.rows[0].id });
  } catch (err) {
    console.error('Create practice failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// CREATE admin for a practice with primary_admin logic
router.post('/create-admin', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    const { username, email, password, practice_id } = req.body;

    const existingPrimary = await pool.query(
      `SELECT id FROM users WHERE practice_id = $1 AND primary_admin = true AND archived_at IS NULL`,
      [practice_id]
    );

    const isPrimaryAdmin = existingPrimary.rows.length === 0;

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    await pool.query(
      `INSERT INTO users (username, email, password_hash, role, practice_id, primary_admin, created_at)
       VALUES ($1, $2, $3, 'administrator', $4, $5, NOW())`,
      [username, email, hashedPassword, practice_id, isPrimaryAdmin]
    );

    res.json({ message: `Administrator created${isPrimaryAdmin ? ' as primary admin' : ''}` });
  } catch (err) {
    console.error('Create admin failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET all practices including primary admin id
router.get('/practices', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
         p.id, 
         p.practice_name, 
         p.address, 
         p.phone_number, 
         p.preferred_pharmacy,
         u.id AS primary_admin_id
       FROM practices p
       LEFT JOIN users u 
         ON u.practice_id = p.id 
        AND u.primary_admin = true 
        AND u.archived_at IS NULL
       ORDER BY p.id`
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Fetch practices failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET single practice
router.get('/practices/:id', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, practice_name, address, phone_number, preferred_pharmacy 
       FROM practices WHERE id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Practice not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Fetch practice failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT practice to support preferred_pharmacy
router.put('/practices/:id', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    let { practice_name, address, phone_number, preferred_pharmacy } = req.body;

    if (preferred_pharmacy === '' || preferred_pharmacy === null) {
      preferred_pharmacy = null;
    } else {
      preferred_pharmacy = parseInt(preferred_pharmacy);
      if (isNaN(preferred_pharmacy)) {
        return res.status(400).json({ error: 'Invalid preferred_pharmacy ID' });
      }
    }

    await pool.query(
      `UPDATE practices 
       SET practice_name = $1, address = $2, phone_number = $3, preferred_pharmacy = $4 
       WHERE id = $5`,
      [practice_name, address, phone_number, preferred_pharmacy, req.params.id]
    );

    res.json({ message: 'Practice updated' });
  } catch (err) {
    console.error('Update practice failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET all users across all practices
router.get('/users', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        u.id, 
        u.username, 
        u.first_name, 
        u.last_name, 
        u.role, 
        u.practice_id, 
        u.primary_admin,
        p.practice_name
      FROM users u
      JOIN practices p ON u.practice_id = p.id
      WHERE u.archived_at IS NULL
      ORDER BY u.id
    `);

    res.json(result.rows);
  } catch (err) {
    console.error('Fetch all users failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET single user by ID
router.get('/users/:id', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        u.id, 
        u.username, 
        u.email, 
        u.first_name, 
        u.last_name, 
        u.role, 
        u.practice_id, 
        u.primary_admin,
        p.practice_name
      FROM users u
      JOIN practices p ON u.practice_id = p.id
      WHERE u.id = $1
    `, [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Fetch single user failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET all audit logs
router.get('/audit-logs', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        al.id,
        al.user_id,
        u.username,
        al.action,
        al.details,
        al.endpoint,
        al.method,
        al.ip_address,
        al.created_at
      FROM audit_log al
      LEFT JOIN users u ON al.user_id = u.id
      ORDER BY al.id DESC
      LIMIT 500
    `);

    res.json(result.rows);
  } catch (err) {
    console.error('Fetch audit logs failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// UPDATE user details (with primary admin logic)
router.put('/users/:id', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    const { email, password, role, first_name, last_name, practice_id, primary_admin } = req.body;

    const check = await pool.query(
      `SELECT archived_at, practice_id FROM users WHERE id = $1`,
      [req.params.id]
    );

    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (check.rows[0].archived_at) {
      return res.status(400).json({ error: 'Cannot update an archived user' });
    }

    const effectivePracticeId = practice_id || check.rows[0].practice_id;

    if (primary_admin === true) {
      await pool.query(
        `UPDATE users SET primary_admin = false 
         WHERE practice_id = $1 AND id != $2 AND archived_at IS NULL`,
        [effectivePracticeId, req.params.id]
      );
    }

    const fields = [];
    const values = [];
    let i = 1;

    if (email) {
      fields.push(`email = $${i++}`);
      values.push(email);
    }
    if (first_name) {
      fields.push(`first_name = $${i++}`);
      values.push(first_name);
    }
    if (last_name) {
      fields.push(`last_name = $${i++}`);
      values.push(last_name);
    }
    if (role) {
      fields.push(`role = $${i++}`);
      values.push(role);
    }
    if (practice_id) {
      fields.push(`practice_id = $${i++}`);
      values.push(practice_id);
    }
    if (typeof primary_admin !== 'undefined') {
      fields.push(`primary_admin = $${i++}`);
      values.push(primary_admin);
    }
    if (password) {
      const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
      fields.push(`password_hash = $${i++}`);
      values.push(hashedPassword);
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(req.params.id);

    const query = `UPDATE users SET ${fields.join(', ')} WHERE id = $${i}`;
    const result = await pool.query(query, values);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'User not updated' });
    }

    res.json({ message: 'User updated' });
  } catch (err) {
    console.error('Superadmin update user failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ARCHIVE user
router.post('/users/:id/archive', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE users SET archived_at = NOW() WHERE id = $1`,
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'User not found or already archived' });
    }

    res.json({ message: 'User archived' });
  } catch (err) {
    console.error('Superadmin archive user failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET archived users
router.get('/archived-users', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        u.id, 
        u.username, 
        u.first_name, 
        u.last_name, 
        u.role, 
        u.practice_id, 
        p.practice_name, 
        u.archived_at
      FROM users u
      JOIN practices p ON u.practice_id = p.id
      WHERE u.archived_at IS NOT NULL
      ORDER BY u.archived_at DESC
    `);

    res.json(result.rows);
  } catch (err) {
    console.error('Fetch archived users failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// UNARCHIVE user
router.post('/users/:id/unarchive', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE users SET archived_at = NULL WHERE id = $1`,
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'User not found or already unarchived' });
    }

    res.json({ message: 'User unarchived' });
  } catch (err) {
    console.error('Superadmin unarchive user failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET all pharmacies
router.get('/pharmacies', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, pharmacy_name, address, phone_number FROM pharmacies ORDER BY pharmacy_name`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch pharmacies failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// UPDATE a pharmacy
router.put('/pharmacies/:id', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    const { pharmacy_name, address, phone_number } = req.body;

    if (!pharmacy_name || !address || !phone_number) {
      return res.status(400).json({ error: 'Pharmacy name, address, and phone number are required' });
    }

    const result = await pool.query(
      `UPDATE pharmacies
       SET pharmacy_name = $1, address = $2, phone_number = $3
       WHERE id = $4
       RETURNING id`,
      [pharmacy_name, address, phone_number, req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Pharmacy not found' });
    }

    res.json({ message: 'Pharmacy updated', pharmacyId: result.rows[0].id });
  } catch (err) {
    console.error('Update pharmacy failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// CREATE a new pharmacy
router.post('/pharmacies', authenticateToken, requireRole('superadmin'), async (req, res) => {
  try {
    const { pharmacy_name, address, phone_number } = req.body;

    if (!pharmacy_name || !address || !phone_number) {
      return res.status(400).json({ error: 'Pharmacy name, address, and phone number are required' });
    }

    const result = await pool.query(
      `INSERT INTO pharmacies (pharmacy_name, address, phone_number)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [pharmacy_name, address, phone_number]
    );

    res.status(201).json({ message: 'Pharmacy created', pharmacyId: result.rows[0].id });
  } catch (err) {
    console.error('Create pharmacy failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// CREATE a superadmin user (utility route)
// NOTE: Remove or secure this route after first use!
// router.post('/create-superadmin', async (req, res) => {
//   try {
//     const { username, email, password } = req.body;

//     if (!username || !email || !password) {
//       return res.status(400).json({ error: 'Username, email, and password are required' });
//     }
    // compilation error intentionally inserted to make this break if it is run
    // raise Exception("kaboom");
//     const hashed Password = await bcrypt.hash(password, SALT_ROUNDS);

//     await pool.query(
//       `INSERT INTO users (username, email, password_hash, role, primary_admin, created_at)
//        VALUES ($1, $2, $3, 'superadmin', true, NOW())`,
//       [username, email, hashedPassword]
//     );

//     res.json({ message: 'Superadmin user created successfully' });
//   } catch (err) {
//     console.error('Create superadmin failed:', err);
//     res.status(500).json({ error: 'Internal server error' });
//   }
// });



module.exports = router;
