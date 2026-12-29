const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const router = express.Router();

const generateTokens = (user) => {
  const payload = { id_user: user.id_user, email: user.email, role: user.role };
  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });
  const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
  return { accessToken, refreshToken };
};

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { nama, email, password, role = 'user', tinggi_badan = 165, berat_badan = 60 } = req.body;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!nama || nama.trim().length < 3) {
      return res.status(400).json({ success: false, message: 'Nama minimal 3 karakter.' });
    }
    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Format email tidak valid.' });
    }
    if (!password || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password minimal 8 karakter.' });
    }

    const [existing] = await pool.query('SELECT id_user FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Email sudah terdaftar.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const validRole = role === 'admin' ? 'admin' : 'user';

    const [result] = await pool.query(
      'INSERT INTO users (nama, email, password_hash, role, tinggi_badan, berat_badan, target_langkah) VALUES (?, ?, ?, ?, ?, ?, 10000)',
      [nama.trim(), email.trim(), passwordHash, validRole, tinggi_badan, berat_badan]
    );

    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil.',
      data: { id_user: result.insertId, nama: nama.trim(), email: email.trim(), role: validRole },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Email atau password salah.' });
    }

    const tokens = generateTokens(user);
    res.json({
      success: true,
      message: 'Login berhasil.',
      data: {
        access_token: tokens.accessToken,
        refresh_token: tokens.refreshToken,
        user: {
          id_user: user.id_user,
          nama: user.nama,
          email: user.email,
          role: user.role,
          tinggi_badan: Number(user.tinggi_badan),
          berat_badan: Number(user.berat_badan),
          target_langkah: user.target_langkah,
        },
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res) => {
  const { refresh_token } = req.body;
  if (!refresh_token) {
    return res.status(401).json({ success: false, message: 'Refresh token tidak ditemukan.' });
  }

  try {
    const decoded = jwt.verify(refresh_token, process.env.JWT_REFRESH_SECRET);
    const tokens = generateTokens(decoded);
    res.json({
      success: true,
      data: { access_token: tokens.accessToken, refresh_token: tokens.refreshToken },
    });
  } catch (err) {
    return res.status(403).json({ success: false, message: 'Refresh token tidak valid.' });
  }
});

module.exports = router;