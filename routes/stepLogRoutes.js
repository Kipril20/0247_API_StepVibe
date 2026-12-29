const express = require('express');
const pool = require('../config/db');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

const calculateMetrics = (steps, tinggiCm, beratKg) => {
  const strideMeters = ((Number(tinggiCm) || 165) * 0.415) / 100;
  const jarakKm = (steps * strideMeters) / 1000;
  const kalori = steps * ((Number(beratKg) || 60) * 0.00065);
  return {
    jarak_km: Number(jarakKm.toFixed(2)),
    kalori_terbakar: Number(kalori.toFixed(2)),
  };
};

// GET /api/step-logs?q=&tanggal=
router.get('/', verifyToken, async (req, res) => {
  try {
    const { q = '', tanggal = '' } = req.query;
    let sql = 'SELECT * FROM step_logs WHERE id_user = ?';
    const params = [req.user.id_user];

    if (tanggal) {
      sql += ' AND tanggal = ?';
      params.push(tanggal);
    }
    if (q) {
      sql += ' AND (catatan LIKE ? OR tanggal LIKE ?)';
      params.push(`%${q}%`, `%${q}%`);
    }
    sql += ' ORDER BY tanggal DESC, id_log DESC';

    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/step-logs
router.post('/', verifyToken, async (req, res) => {
  try {
    const { tanggal, jumlah_langkah, catatan = '' } = req.body;
    const steps = parseInt(jumlah_langkah, 10);
    if (!tanggal || !steps || steps < 1 || steps > 100000) {
      return res.status(400).json({ success: false, message: 'Tanggal wajib diisi dan langkah harus 1 - 100.000.' });
    }

    const [userRows] = await pool.query(
      'SELECT tinggi_badan, berat_badan FROM users WHERE id_user = ?',
      [req.user.id_user]
    );
    const metrics = calculateMetrics(steps, userRows[0]?.tinggi_badan, userRows[0]?.berat_badan);

    const [result] = await pool.query(
      'INSERT INTO step_logs (id_user, tanggal, jumlah_langkah, jarak_km, kalori_terbakar, catatan) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id_user, tanggal, steps, metrics.jarak_km, metrics.kalori_terbakar, catatan]
    );

    res.status(201).json({
      success: true,
      message: 'Catatan langkah ditambahkan.',
      data: { id_log: result.insertId, tanggal, jumlah_langkah: steps, ...metrics, catatan },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/step-logs/:id
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { tanggal, jumlah_langkah, catatan = '' } = req.body;
    const steps = parseInt(jumlah_langkah, 10);
    if (!tanggal || !steps || steps < 1 || steps > 100000) {
      return res.status(400).json({ success: false, message: 'Tanggal wajib diisi dan langkah harus 1 - 100.000.' });
    }

    const [userRows] = await pool.query(
      'SELECT tinggi_badan, berat_badan FROM users WHERE id_user = ?',
      [req.user.id_user]
    );
    const metrics = calculateMetrics(steps, userRows[0]?.tinggi_badan, userRows[0]?.berat_badan);

    const [result] = await pool.query(
      'UPDATE step_logs SET tanggal = ?, jumlah_langkah = ?, jarak_km = ?, kalori_terbakar = ?, catatan = ? WHERE id_log = ? AND id_user = ?',
      [tanggal, steps, metrics.jarak_km, metrics.kalori_terbakar, catatan, req.params.id, req.user.id_user]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Catatan langkah tidak ditemukan.' });
    }
    res.json({ success: true, message: 'Catatan langkah diperbarui.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/step-logs/:id
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const [result] = await pool.query(
      'DELETE FROM step_logs WHERE id_log = ? AND id_user = ?',
      [req.params.id, req.user.id_user]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Catatan langkah tidak ditemukan.' });
    }
    res.json({ success: true, message: 'Catatan langkah dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;