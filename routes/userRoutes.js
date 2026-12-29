const express = require('express');
const pool = require('../config/db');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/profile
router.get('/', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id_user, nama, email, role, tinggi_badan, berat_badan, target_langkah, created_at FROM users WHERE id_user = ?',
      [req.user.id_user]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/profile
router.put('/', verifyToken, async (req, res) => {
  try {
    const { nama, tinggi_badan, berat_badan, target_langkah } = req.body;
    const parsedTarget = Number(target_langkah ?? 10000);

    if (!nama || nama.trim().length < 3) {
      return res.status(400).json({ success: false, message: 'Nama minimal 3 karakter.' });
    }
    if (parsedTarget < 1000) {
      return res.status(400).json({ success: false, message: 'Target langkah minimal 1.000.' });
    }

    await pool.query(
      'UPDATE users SET nama = ?, tinggi_badan = ?, berat_badan = ?, target_langkah = ? WHERE id_user = ?',
      [nama.trim(), tinggi_badan, berat_badan, parsedTarget, req.user.id_user]
    );
    res.json({ success: true, message: 'Profil berhasil diperbarui.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;