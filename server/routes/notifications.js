const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authenticateToken } = require('../authMiddleware');

// Get all notifications (optionally filter by unread)
router.get('/', authenticateToken, async (req, res) => {
  const { unread } = req.query;
  const isUnread = unread === 'true';

  try {
    const result = await pool.query(
      `SELECT * FROM notifications
       WHERE user_id = $1
       ${isUnread ? 'AND read_at IS NULL' : ''}
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Fetch notifications failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark as read
router.patch('/:id/read', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE notifications
       SET read_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Mark as read failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark as dismissed
router.patch('/:id/dismiss', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE notifications
       SET dismissed_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Dismiss notification failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
