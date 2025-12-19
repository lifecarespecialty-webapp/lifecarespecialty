const express = require('express');
const router = express.Router();
const pool = require('../db');
const { authenticateToken } = require('../authMiddleware');
const logAudit = require('../utils/logAudit');
const { getLatestPrescriptionStatus } = require('../utils/prescriptionUtils');
const { notifyUsersByRole } = require('../utils/notifications');


// helper to enforce role
function checkDoctorOrNurse(req, res) {
  if (req.user.role !== 'doctor' && req.user.role !== 'nurse') {
    res.status(403).json({ error: 'Only doctors or nurses allowed' });
    return false;
  }
  return true;
}

function checkDoctor(req, res) {
  if (req.user.role !== 'doctor') {
    res.status(403).json({ error: 'Only doctors allowed' });
    return false;
  }
  return true;
}

function checkNotSuperadmin(req, res) {
  if (req.user.role === 'superadmin') {
    res.status(403).json({ error: 'Superadmins are not allowed to perform this action' });
    return false;
  }
  return true;
}

// Create prescription
router.post('/', authenticateToken, async (req, res) => {
  if (!checkDoctorOrNurse(req, res)) return;
  const { drug_name, patient_id } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO prescriptions 
       (drug_name, patient_id, practice_id, prepared_by)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [drug_name, patient_id, req.user.practice_id, req.user.id]
    );

    const prescription = result.rows[0];

    // Insert into prescription_history
    await pool.query(
      `INSERT INTO prescription_history 
       (prescription_id, drug_name, practice_id, prepared_by, prepared_at, 
        approved_by, approved_at, patient_id, archived_at, denied_at, denied_by, 
        status, status_date)
       VALUES ($1, $2, $3, $4, $5, 
               $6, $7, $8, $9, $10, $11, 
               $12, NOW())`,
      [
        prescription.id,
        prescription.drug_name,
        prescription.practice_id,
        prescription.prepared_by,
        prescription.prepared_at,
        prescription.approved_by,
        prescription.approved_at,
        prescription.patient_id,
        prescription.archived_at,
        prescription.denied_at,
        prescription.denied_by,
        'created'
      ]
    );

    await logAudit({
      userId: req.user.id,
      username: req.user.username,
      endpoint: req.originalUrl,
      method: req.method,
      action: 'create_prescription',
      details: {
        statusCode: 201,
        user_id: req.user.id,
        prescription_id: prescription.id,
        practice_id: req.user.practice_id
      },
      ipAddress: req.headers['x-forwarded-for'] || req.ip
    });

    await notifyUsersByRole({
      practiceId: req.user.practice_id,
      role: 'doctor', // or 'doctor', 'nurse', 'administrator'.
      title: 'New Prescription Created',
      message: `A new prescription for ${prescription.drug_name} was added.`,
      source: 'prescription',
      sourceId: prescription.id,
      push: false
    });

    res.status(201).json(prescription);
  } catch (err) {
    console.error('Create prescription failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// Approve — only doctors
router.patch('/:id/approve', authenticateToken, async (req, res) => {
  if (!checkDoctor(req, res)) return;
  try {
    const updateResult = await pool.query(
      `UPDATE prescriptions 
       SET approved_at = NOW(), approved_by = $1
       WHERE id = $2 AND practice_id = $3
       RETURNING *`,
      [req.user.id, req.params.id, req.user.practice_id]
    );

    const prescription = updateResult.rows[0];

    if (!prescription) {
      return res.status(404).json({ error: 'Prescription not found' });
    }

    // Insert into prescription_history with updated status
    await pool.query(
      `INSERT INTO prescription_history 
       (prescription_id, drug_name, practice_id, prepared_by, prepared_at, 
        approved_by, approved_at, patient_id, archived_at, denied_at, denied_by, 
        status, status_date)
       VALUES ($1, $2, $3, $4, $5, 
               $6, $7, $8, $9, $10, $11, 
               $12, NOW())`,
      [
        prescription.id,
        prescription.drug_name,
        prescription.practice_id,
        prescription.prepared_by,
        prescription.prepared_at,
        prescription.approved_by,
        prescription.approved_at,
        prescription.patient_id,
        prescription.archived_at,
        prescription.denied_at,
        prescription.denied_by,
        'doctor_approved'
      ]
    );

    await logAudit({
      userId: req.user.id,
      username: req.user.username,
      endpoint: req.originalUrl,
      method: req.method,
      action: 'approve_prescription',
      details: {
        statusCode: 200,
        user_id: req.user.id,
        prescription_id: parseInt(req.params.id),
        practice_id: req.user.practice_id
      },
      ipAddress: req.headers['x-forwarded-for'] || req.ip
    });

    res.json({ message: 'Prescription approved' });
  } catch (err) {
    console.error('Approve prescription failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// Deny
router.patch('/:id/deny', authenticateToken, async (req, res) => {
  if (!checkDoctorOrNurse(req, res)) return;
  try {
    const updateResult = await pool.query(
      `UPDATE prescriptions 
       SET denied_at = NOW(), denied_by = $1
       WHERE id = $2 AND practice_id = $3
       RETURNING *`,
      [req.user.id, req.params.id, req.user.practice_id]
    );

    const prescription = updateResult.rows[0];

    if (!prescription) {
      return res.status(404).json({ error: 'Prescription not found' });
    }

    await pool.query(
      `INSERT INTO prescription_history 
       (prescription_id, drug_name, practice_id, prepared_by, prepared_at, 
        approved_by, approved_at, patient_id, archived_at, denied_at, denied_by, 
        status, status_date)
       VALUES ($1, $2, $3, $4, $5, 
               $6, $7, $8, $9, $10, $11, 
               $12, NOW())`,
      [
        prescription.id,
        prescription.drug_name,
        prescription.practice_id,
        prescription.prepared_by,
        prescription.prepared_at,
        prescription.approved_by,
        prescription.approved_at,
        prescription.patient_id,
        prescription.archived_at,
        prescription.denied_at,
        prescription.denied_by,
        'denied'
      ]
    );

    await logAudit({
      userId: req.user.id,
      username: req.user.username,
      endpoint: req.originalUrl,
      method: req.method,
      action: 'deny_prescription',
      details: {
        statusCode: 200,
        user_id: req.user.id,
        prescription_id: parseInt(req.params.id),
        practice_id: req.user.practice_id
      },
      ipAddress: req.headers['x-forwarded-for'] || req.ip
    });

    res.json({ message: 'Prescription denied' });
  } catch (err) {
    console.error('Deny prescription failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// Archive
router.patch('/:id/archive', authenticateToken, async (req, res) => {
  if (!checkNotSuperadmin(req, res)) return;
  try {
    const updateResult = await pool.query(
      `UPDATE prescriptions 
       SET archived_at = NOW()
       WHERE id = $1 AND practice_id = $2
       RETURNING *`,
      [req.params.id, req.user.practice_id]
    );

    const prescription = updateResult.rows[0];

    if (!prescription) {
      return res.status(404).json({ error: 'Prescription not found' });
    }

    await pool.query(
      `INSERT INTO prescription_history 
       (prescription_id, drug_name, practice_id, prepared_by, prepared_at, 
        approved_by, approved_at, patient_id, archived_at, denied_at, denied_by, 
        status, status_date)
       VALUES ($1, $2, $3, $4, $5, 
               $6, $7, $8, $9, $10, $11, 
               $12, NOW())`,
      [
        prescription.id,
        prescription.drug_name,
        prescription.practice_id,
        prescription.prepared_by,
        prescription.prepared_at,
        prescription.approved_by,
        prescription.approved_at,
        prescription.patient_id,
        prescription.archived_at,
        prescription.denied_at,
        prescription.denied_by,
        'archived'
      ]
    );

    await logAudit({
      userId: req.user.id,
      username: req.user.username,
      endpoint: req.originalUrl,
      method: req.method,
      action: 'archive_prescription',
      details: {
        statusCode: 200,
        user_id: req.user.id,
        prescription_id: parseInt(req.params.id),
        practice_id: req.user.practice_id
      },
      ipAddress: req.headers['x-forwarded-for'] || req.ip
    });

    res.json({ message: 'Prescription archived' });
  } catch (err) {
    console.error('Archive prescription failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// Unarchive
router.patch('/:id/unarchive', authenticateToken, async (req, res) => {
  if (!checkDoctorOrNurse(req, res)) return;
  try {
    const updateResult = await pool.query(
      `UPDATE prescriptions 
       SET archived_at = NULL 
       WHERE id = $1 AND practice_id = $2
       RETURNING *`,
      [req.params.id, req.user.practice_id]
    );

    const prescription = updateResult.rows[0];

    if (!prescription) {
      return res.status(404).json({ error: 'Prescription not found' });
    }

    await pool.query(
      `INSERT INTO prescription_history 
       (prescription_id, drug_name, practice_id, prepared_by, prepared_at, 
        approved_by, approved_at, patient_id, archived_at, denied_at, denied_by, 
        status, status_date)
       VALUES ($1, $2, $3, $4, $5, 
               $6, $7, $8, $9, $10, $11, 
               $12, NOW())`,
      [
        prescription.id,
        prescription.drug_name,
        prescription.practice_id,
        prescription.prepared_by,
        prescription.prepared_at,
        prescription.approved_by,
        prescription.approved_at,
        prescription.patient_id,
        prescription.archived_at,
        prescription.denied_at,
        prescription.denied_by,
        'unarchived'
      ]
    );

    await logAudit({
      userId: req.user.id,
      username: req.user.username,
      endpoint: req.originalUrl,
      method: req.method,
      action: 'unarchive_prescription',
      details: {
        statusCode: 200,
        user_id: req.user.id,
        prescription_id: parseInt(req.params.id),
        practice_id: req.user.practice_id
      },
      ipAddress: req.headers['x-forwarded-for'] || req.ip
    });

    res.json({ message: 'Prescription unarchived' });
  } catch (err) {
    console.error('Unarchive prescription failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});


// Everything else unchanged
router.get('/', authenticateToken, async (req, res) => {
  if (!checkNotSuperadmin(req, res)) return;
  try {
    const result = await pool.query(
      `SELECT * FROM prescriptions 
       WHERE approved_at IS NULL 
         AND denied_at IS NULL 
         AND archived_at IS NULL 
         AND practice_id = $1
       ORDER BY id`,
      [req.user.practice_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch prescriptions failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/archived', authenticateToken, async (req, res) => {
  if (!checkNotSuperadmin(req, res)) return;
  try {
    const result = await pool.query(
      `SELECT * FROM prescriptions 
       WHERE archived_at IS NOT NULL AND practice_id = $1
       ORDER BY id`,
      [req.user.practice_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch archived prescriptions failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/history', authenticateToken, async (req, res) => {
  if (!checkNotSuperadmin(req, res)) return;
  try {
    const result = await pool.query(
      `SELECT 
         prescriptions.*, 
         patients.name AS patient_name,
         u.first_name AS preparer_first_name,
         u.last_name AS preparer_last_name
       FROM prescriptions
       LEFT JOIN patients ON prescriptions.patient_id = patients.id
       LEFT JOIN users u ON prescriptions.prepared_by = u.id
       WHERE (
         prescriptions.archived_at IS NOT NULL OR 
         prescriptions.denied_at IS NOT NULL OR 
         prescriptions.approved_at IS NOT NULL
       )
       AND prescriptions.practice_id = $1
       ORDER BY prescriptions.id DESC`,
      [req.user.practice_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch prescription history failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticateToken, async (req, res) => {
  if (!checkNotSuperadmin(req, res)) return;
  try {
    const result = await pool.query(
      `SELECT * FROM prescriptions WHERE id = $1 AND practice_id = $2`,
      [req.params.id, req.user.practice_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Prescription not found' });
    }

    const prescription = result.rows[0];

    // 🔍 Add the current status
    const status = await getLatestPrescriptionStatus(prescription.id);
    prescription.status = status;

    res.json(prescription);
  } catch (err) {
    console.error('Fetch prescription by ID failed:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
