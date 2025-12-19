const pool = require('../db');

async function getLatestPrescriptionStatus(prescriptionId) {
  const result = await pool.query(
    `SELECT status
     FROM prescription_history
     WHERE prescription_id = $1
     ORDER BY status_date DESC
     LIMIT 1`,
    [prescriptionId]
  );

  return result.rows[0]?.status || 'unknown';
}

module.exports = {
  getLatestPrescriptionStatus
};
