const express = require('express');
const router = express.Router();
const pool = require('../db');
const bcrypt = require('bcrypt');
const { authenticateToken } = require('../authMiddleware');
const SALT_ROUNDS = 10;

const allowedRoles = ['administrator', 'doctor', 'nurse'];

function checkRole(req, res) {
  if (!allowedRoles.includes(req.user.role)) {
    res.status(403).json({ error: 'Forbidden' });
    return false;
  }
  return true;
}

// GET all users
router.get('/users', authenticateToken, async (req, res) => {
  if (!checkRole(req, res)) return;

  try {
    const result = await pool.query(
      `SELECT id, username, email, role, first_name, last_name, primary_admin, dark_mode
       FROM users 
       WHERE practice_id = $1 AND archived_at IS NULL
       ORDER BY username`,
      [req.user.practice_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch users failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET single user
router.get('/users/:id', authenticateToken, async (req, res) => {
  if (!checkRole(req, res)) return;

  try {
    const result = await pool.query(
      `SELECT id, username, email, role, first_name, last_name, primary_admin, dark_mode
       FROM users 
       WHERE id = $1 AND practice_id = $2`,
      [req.params.id, req.user.practice_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Fetch user failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST create user
router.post('/create-user', authenticateToken, async (req, res) => {
  if (!checkRole(req, res)) return;

  const { username, email, password, role, first_name, last_name, dark_mode } = req.body;

  if (!username || !password || !role) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const adminPracticeId = req.user.practice_id;

    const result = await pool.query(
      `INSERT INTO users 
        (username, email, password_hash, role, practice_id, first_name, last_name, dark_mode, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
       RETURNING id`,
      [username, email, hashedPassword, role, adminPracticeId, first_name, last_name, dark_mode || false]
    );

    res.json({ message: 'User created', userId: result.rows[0].id });
  } catch (err) {
    console.error('Create user failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT update user
router.put('/users/:id', authenticateToken, async (req, res) => {
  if (!checkRole(req, res)) return;

  const { email, password, role, first_name, last_name, primary_admin, dark_mode } = req.body;

  try {
    const check = await pool.query(
      `SELECT archived_at FROM users WHERE id = $1 AND practice_id = $2`,
      [req.params.id, req.user.practice_id]
    );

    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (check.rows[0].archived_at) {
      return res.status(400).json({ error: 'Cannot modify archived user' });
    }

    // Prevent admins from changing their own role to a non-admin role
    if (parseInt(req.params.id) === req.user.id && role && role !== 'administrator' && req.user.role === 'administrator') {
      return res.status(400).json({ error: 'You cannot change your own role to a non-admin role' });
    }

    // Prevent nurses from changing their own role to doctor
    if (req.user.role === 'nurse' && parseInt(req.params.id) === req.user.id && role === 'doctor') {
      return res.status(400).json({ error: 'Nurses cannot change their own role to Doctor' });
    }

    // Prevent doctors from downgrading themselves to nurse or admin
    if (req.user.role === 'doctor' && parseInt(req.params.id) === req.user.id && (role === 'nurse' || role === 'administrator')) {
      return res.status(400).json({ error: 'Doctors cannot change their own role to Nurse or Administrator' });
    }

    if (primary_admin === true) {
      await pool.query(
        `UPDATE users SET primary_admin = false 
         WHERE practice_id = $1 AND id != $2`,
        [req.user.practice_id, req.params.id]
      );
    }

    const fields = [];
    const values = [];
    let i = 1;

    if (email) { fields.push(`email = $${i++}`); values.push(email); }
    if (role) { fields.push(`role = $${i++}`); values.push(role); }
    if (first_name) { fields.push(`first_name = $${i++}`); values.push(first_name); }
    if (last_name) { fields.push(`last_name = $${i++}`); values.push(last_name); }
    if (typeof primary_admin !== 'undefined') {
      fields.push(`primary_admin = $${i++}`);
      values.push(primary_admin);
    }
    if (typeof dark_mode !== 'undefined') {
      fields.push(`dark_mode = $${i++}`);
      values.push(dark_mode);
    }
    if (password) {
      const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
      fields.push(`password_hash = $${i++}`);
      values.push(hashedPassword);
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(req.params.id, req.user.practice_id);

    const query = `UPDATE users SET ${fields.join(', ')} 
                   WHERE id = $${i++} AND practice_id = $${i}`;
    const result = await pool.query(query, values);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'User not updated' });
    }

    res.json({ message: 'User updated' });
  } catch (err) {
    console.error('Update user failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ARCHIVE user (soft delete)
router.put('/users/:id/archive', authenticateToken, async (req, res) => {
  if (!checkRole(req, res)) return;

  try {
    const result = await pool.query(
      `UPDATE users 
       SET archived_at = NOW() 
       WHERE id = $1 AND practice_id = $2 AND archived_at IS NULL`,
      [req.params.id, req.user.practice_id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'User not found or already archived' });
    }

    res.json({ message: 'User archived' });
  } catch (err) {
    console.error('Admin archive user failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// UNARCHIVE user
router.put('/users/:id/unarchive', authenticateToken, async (req, res) => {
  if (!checkRole(req, res)) return;

  try {
    const result = await pool.query(
      `UPDATE users 
       SET archived_at = NULL 
       WHERE id = $1 AND practice_id = $2 AND archived_at IS NOT NULL`,
      [req.params.id, req.user.practice_id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'User not found or already active' });
    }

    res.json({ message: 'User unarchived' });
  } catch (err) {
    console.error('Admin unarchive user failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET archived users in practice
router.get('/archived-users', authenticateToken, async (req, res) => {
  if (!checkRole(req, res)) return;

  try {
    const result = await pool.query(
      `SELECT id, username, email, role, first_name, last_name, archived_at
       FROM users
       WHERE practice_id = $1 AND archived_at IS NOT NULL
       ORDER BY archived_at DESC`,
      [req.user.practice_id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Fetch archived users (admin) failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});


module.exports = router;
