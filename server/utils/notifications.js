const pool = require('../db');

// Existing function (already implemented)
async function createNotification({ userId, title, message = '', source = null, sourceId = null, push = false }) {
  try {
    const result = await pool.query(
      `INSERT INTO notifications (user_id, title, message, source, source_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, title, message, source, sourceId]
    );

    const notification = result.rows[0];

    if (push) {
      await sendPushNotification(userId, {
        title,
        message,
        source,
        sourceId
      });
    }

    return notification;
  } catch (err) {
    console.error('Failed to create notification:', err);
    throw err;
  }
}

// New bulk notification function
async function notifyUsersByRole({ practiceId, role, title, message = '', source = null, sourceId = null, push = false }) {
  try {
    const result = await pool.query(
      `SELECT id FROM users WHERE practice_id = $1 AND role = $2`,
      [practiceId, role]
    );

    const users = result.rows;

    const notifications = await Promise.all(
      users.map(user =>
        createNotification({
          userId: user.id,
          title,
          message,
          source,
          sourceId,
          push
        })
      )
    );

    return notifications;
  } catch (err) {
    console.error('Failed to send notifications by role:', err);
    throw err;
  }
}

// Placeholder (unchanged)
async function sendPushNotification(userId, payload) {
  console.log(`[PUSH] Would send to user ${userId}:`, payload);
}

module.exports = {
  createNotification,
  notifyUsersByRole
};
