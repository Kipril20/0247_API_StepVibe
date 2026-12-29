const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const stepLogRoutes = require('./routes/stepLogRoutes');
const reminderRoutes = require('./routes/reminderRoutes');
const badgeRoutes = require('./routes/badgeRoutes');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => res.json({ message: 'StepVibe API is running!' }));

app.use('/api/auth', authRoutes);
app.use('/api/profile', userRoutes);
app.use('/api/step-logs', stepLogRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/badges', badgeRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`StepVibe API running on http://localhost:${PORT}`));