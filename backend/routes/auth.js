const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Register
router.post('/register', async (req, res) => {
    const { username, email, password } = req.body;
    const db = req.app.locals.db;

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await db.run(
            'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
            [username, email, hashedPassword]
        );
        
        const token = jwt.sign({ id: result.lastID, username }, process.env.JWT_SECRET || 'your_super_secret_key');
        res.status(201).json({ token, user: { id: result.lastID, username, email } });
    } catch (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
            return res.status(400).json({ error: 'Username or Email already exists.' });
        }
        res.status(500).json({ error: err.message });
    }
});

// Login
router.post('/login', async (req, res) => {
    const { identifier, password } = req.body; // identifier can be username or email
    const db = req.app.locals.db;

    try {
        const user = await db.get(
            'SELECT * FROM users WHERE username = ? OR email = ?',
            [identifier, identifier]
        );

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(400).json({ error: 'Invalid credentials.' });
        }

        const token = jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET || 'your_super_secret_key');
        res.json({ token, user: { id: user.id, username: user.username, email: user.email, profile_pic: user.profile_pic, bio: user.bio } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
