const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const authMiddleware = require('../middleware/auth');

// Multer setup for profile pics
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, '../uploads'));
    },
    filename: (req, file, cb) => {
        cb(null, 'profile-' + Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// Get User Profile
router.get('/:username', async (req, res) => {
    const db = req.app.locals.db;
    const { username } = req.params;
    
    // Check for auth token manually to make it optional
    const authHeader = req.headers.authorization;
    let currentUserId = null;
    if (authHeader) {
        try {
            const token = authHeader.split(' ')[1];
            const decoded = require('jsonwebtoken').verify(token, process.env.JWT_SECRET || 'your_super_secret_key');
            currentUserId = decoded.id;
        } catch (e) {}
    }

    try {
        const user = await db.get('SELECT id, username, email, profile_pic, bio, created_at FROM users WHERE username = ?', [username]);
        if (!user) return res.status(404).json({ error: 'User not found' });

        const posts = await db.all('SELECT * FROM posts WHERE user_id = ? ORDER BY created_at DESC', [user.id]);
        const followerCount = await db.get('SELECT COUNT(*) as count FROM follows WHERE following_id = ?', [user.id]);
        const followingCount = await db.get('SELECT COUNT(*) as count FROM follows WHERE follower_id = ?', [user.id]);
        
        let isFollowing = false;
        if (currentUserId && currentUserId !== user.id) {
            const follow = await db.get('SELECT * FROM follows WHERE follower_id = ? AND following_id = ?', [currentUserId, user.id]);
            isFollowing = !!follow;
        }

        res.json({
            user,
            posts,
            followers: followerCount.count,
            following: followingCount.count,
            isFollowing
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Follow/Unfollow User
router.post('/:id/follow', authMiddleware, async (req, res) => {
    const db = req.app.locals.db;
    const followingId = req.params.id;
    const followerId = req.user.id;

    if (followingId == followerId) return res.status(400).json({ error: 'You cannot follow yourself' });

    try {
        const existingFollow = await db.get('SELECT * FROM follows WHERE follower_id = ? AND following_id = ?', [followerId, followingId]);
        if (existingFollow) {
            await db.run('DELETE FROM follows WHERE follower_id = ? AND following_id = ?', [followerId, followingId]);
            return res.json({ message: 'Unfollowed', followed: false });
        } else {
            await db.run('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)', [followerId, followingId]);
            return res.json({ message: 'Followed', followed: true });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update Profile
router.post('/update', authMiddleware, upload.single('profile_pic'), async (req, res) => {
    const { bio } = req.body;
    const db = req.app.locals.db;
    const userId = req.user.id;
    let query = 'UPDATE users SET bio = ?';
    let params = [bio];

    if (req.file) {
        query += ', profile_pic = ?';
        params.push(`/uploads/${req.file.filename}`);
    }

    query += ' WHERE id = ?';
    params.push(userId);

    try {
        await db.run(query, params);
        const updatedUser = await db.get('SELECT id, username, email, profile_pic, bio FROM users WHERE id = ?', [userId]);
        res.json({ message: 'Profile updated', user: updatedUser });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
