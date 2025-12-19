const pool = require('../db');

async function logAudit({ userId, username, endpoint, method, action, details, ipAddress }) {
  try {
    await pool.query(
      `INSERT INTO audit_log 
       (user_id, username, endpoint, method, action, details, ip_address, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
      [userId, username, endpoint, method, action, JSON.stringify(details), ipAddress]
    );
  } catch (err) {
    console.error('Audit log insert failed:', err);
  }
}

module.exports = logAudit;
