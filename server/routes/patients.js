const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authenticateToken } = require('../authMiddleware');

// Create a new patient
router.post('/', authenticateToken, async (req, res) => {
  const { name, address, preferred_pharmacy, preferred_doctor, birthdate } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO patients (name, address, preferred_pharmacy, preferred_doctor, birthdate)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name, address, preferred_pharmacy, preferred_doctor, birthdate]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create patient failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all active patients
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM patients WHERE archived_at IS NULL ORDER BY id`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch patients failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all archived patients
router.get('/archived', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM patients WHERE archived_at IS NOT NULL ORDER BY id`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch archived patients failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Archive a patient
router.patch('/:id/archive', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE patients SET archived_at = NOW() WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Patient not found or already archived' });
    }
    res.json({ message: 'Patient archived' });
  } catch (err) {
    console.error('Archive patient failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Unarchive a patient
router.patch('/:id/unarchive', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE patients SET archived_at = NULL WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Patient not found or already unarchived' });
    }
    res.json({ message: 'Patient unarchived' });
  } catch (err) {
    console.error('Unarchive patient failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get a single patient
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM patients WHERE id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Fetch patient by ID failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Edit patient details
router.patch('/:id', authenticateToken, async (req, res) => {
  const { name, address, preferred_pharmacy, preferred_doctor, birthdate } = req.body;
  try {
    const result = await pool.query(
      `UPDATE patients
       SET name = $1, address = $2, preferred_pharmacy = $3, preferred_doctor = $4, birthdate = $5
       WHERE id = $6
       RETURNING *`,
      [name, address, preferred_pharmacy, preferred_doctor, birthdate, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Patient not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update patient failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
