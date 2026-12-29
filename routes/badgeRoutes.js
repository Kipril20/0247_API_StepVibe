const express = require('express');
const pool = require('../config/db');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/badges?q=
router.get('/', verifyToken, async (req, res) => {
  try {
    const { q = '' } = req.query;
    const sql = q
      ? 'SELECT * FROM achievement_badges WHERE nama_badge LIKE ? OR deskripsi LIKE ? ORDER BY syarat_langkah ASC'
      : 'SELECT * FROM achievement_badges ORDER BY syarat_langkah ASC';
    const params = q ? [`%${q}%`, `%${q}%`] : [];
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/badges (Admin only)
router.post('/', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { nama_badge, deskripsi, syarat_langkah } = req.body;
    if (!nama_badge || !deskripsi || !syarat_langkah) {
      return res.status(400).json({ success: false, message: 'Nama, deskripsi, dan syarat langkah wajib diisi.' });
    }
    const [result] = await pool.query(
      'INSERT INTO achievement_badges (id_user, nama_badge, deskripsi, syarat_langkah, status_tercapai) VALUES (?, ?, ?, ?, 0)',
      [req.user.id_user, nama_badge, deskripsi, Number(syarat_langkah)]
    );
    res.status(201).json({
      success: true,
      message: 'Lencana berhasil ditambahkan.',
      data: { id_badge: result.insertId },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/badges/:id (Admin only)
router.put('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const { nama_badge, deskripsi, syarat_langkah, status_tercapai = 0 } = req.body;
    const [result] = await pool.query(
      'UPDATE achievement_badges SET nama_badge = ?, deskripsi = ?, syarat_langkah = ?, status_tercapai = ? WHERE id_badge = ?',
      [nama_badge, deskripsi, Number(syarat_langkah), status_tercapai ? 1 : 0, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Lencana tidak ditemukan.' });
    }
    res.json({ success: true, message: 'Lencana diperbarui.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/badges/:id (Admin only)
router.delete('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM achievement_badges WHERE id_badge = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Lencana tidak ditemukan.' });
    }
    res.json({ success: true, message: 'Lencana dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;