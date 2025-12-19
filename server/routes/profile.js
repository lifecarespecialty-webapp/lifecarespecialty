const express = require('express');
const router = express.Router();
const pool = require('../db');
const bcrypt = require('bcrypt');
const { authenticateToken } = require('../authMiddleware');
const SALT_ROUNDS = 10;

// Change password
router.put('/change-password', authenticateToken, async (req, res) => {
  try {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json({ error: 'Missing fields' });
    }

    const result = await pool.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];
    const match = await bcrypt.compare(current_password, user.password_hash);

    if (!match) {
      return res.status(401).json({ error: 'Current password incorrect' });
    }

    const newHashed = await bcrypt.hash(new_password, SALT_ROUNDS);

    await pool.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [newHashed, req.user.id]
    );

    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    console.error('Change password failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});


router.put('/update-profile', authenticateToken, async (req, res) => {
  try {
    const { first_name, last_name, email, dark_mode } = req.body;

    if (!first_name || !last_name) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Normalize to boolean
    const darkModeValue = dark_mode === true || dark_mode === 'true' || dark_mode === 1 || dark_mode === '1';

    await pool.query(
      `UPDATE users 
       SET first_name = $1, last_name = $2, email = $3, dark_mode = $4 
       WHERE id = $5`,
      [first_name, last_name, email, darkModeValue, req.user.id]
    );

    res.json({ message: 'Profile updated successfully' });
  } catch (err) {
    console.error('Update profile failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});


router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT first_name, last_name, email, dark_mode FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Fetch my profile failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
