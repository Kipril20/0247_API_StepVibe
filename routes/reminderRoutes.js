const express = require('express');
const pool = require('../config/db');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/reminders?q=
router.get('/', verifyToken, async (req, res) => {
  try {
    const { q = '' } = req.query;
    const sql = q
      ? 'SELECT * FROM daily_reminders WHERE id_user = ? AND judul LIKE ? ORDER BY waktu_pengingat ASC'
      : 'SELECT * FROM daily_reminders WHERE id_user = ? ORDER BY waktu_pengingat ASC';
    const params = q ? [req.user.id_user, `%${q}%`] : [req.user.id_user];
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/reminders
router.post('/', verifyToken, async (req, res) => {
  try {
    const { judul, waktu_pengingat, hari_aktif = 'Setiap Hari', is_active = 1 } = req.body;
    if (!judul || !waktu_pengingat) {
      return res.status(400).json({ success: false, message: 'Judul dan waktu pengingat wajib diisi.' });
    }
    const [result] = await pool.query(
      'INSERT INTO daily_reminders (id_user, judul, waktu_pengingat, hari_aktif, is_active) VALUES (?, ?, ?, ?, ?)',
      [req.user.id_user, judul, waktu_pengingat, hari_aktif, is_active ? 1 : 0]
    );
    res.status(201).json({
      success: true,
      message: 'Pengingat ditambahkan.',
      data: { id_reminder: result.insertId },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/reminders/:id
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { judul, waktu_pengingat, hari_aktif = 'Setiap Hari', is_active } = req.body;
    const [result] = await pool.query(
      'UPDATE daily_reminders SET judul = ?, waktu_pengingat = ?, hari_aktif = ?, is_active = ? WHERE id_reminder = ? AND id_user = ?',
      [judul, waktu_pengingat, hari_aktif, is_active ? 1 : 0, req.params.id, req.user.id_user]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Pengingat tidak ditemukan.' });
    }
    res.json({ success: true, message: 'Pengingat diperbarui.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/reminders/:id
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const [result] = await pool.query(
      'DELETE FROM daily_reminders WHERE id_reminder = ? AND id_user = ?',
      [req.params.id, req.user.id_user]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Pengingat tidak ditemukan.' });
    }
    res.json({ success: true, message: 'Pengingat dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;