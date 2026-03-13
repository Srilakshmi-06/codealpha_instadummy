const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const authMiddleware = require('../middleware/auth');

// Multer setup for uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, '../uploads'));
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// Create Post
router.post('/', authMiddleware, upload.single('image'), async (req, res) => {
    const { caption } = req.body;
    const db = req.app.locals.db;
    const userId = req.user.id;
    const imageUrl = `/uploads/${req.file.filename}`;

    try {
        const result = await db.run(
            'INSERT INTO posts (user_id, image_url, caption) VALUES (?, ?, ?)',
            [userId, imageUrl, caption]
        );
        res.status(201).json({ id: result.lastID, imageUrl, caption, userId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get Feed
router.get('/feed', async (req, res) => {
    const db = req.app.locals.db;
    
    // Optional auth check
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
        const posts = await db.all(`
            SELECT p.*, u.username, u.profile_pic,
            (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
            (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
            (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as is_liked
            FROM posts p
            JOIN users u ON p.user_id = u.id
            ORDER BY p.created_at DESC
        `, [currentUserId || 0]);
        res.json(posts);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Like/Unlike Post
router.post('/:id/like', authMiddleware, async (req, res) => {
    const db = req.app.locals.db;
    const postId = req.params.id;
    const userId = req.user.id;

    try {
        const existingLike = await db.get('SELECT * FROM likes WHERE post_id = ? AND user_id = ?', [postId, userId]);
        if (existingLike) {
            await db.run('DELETE FROM likes WHERE post_id = ? AND user_id = ?', [postId, userId]);
            return res.json({ message: 'Unliked', liked: false });
        } else {
            await db.run('INSERT INTO likes (post_id, user_id) VALUES (?, ?)', [postId, userId]);
            return res.json({ message: 'Liked', liked: true });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add Comment
router.post('/:id/comment', authMiddleware, async (req, res) => {
    const { content } = req.body;
    const db = req.app.locals.db;
    const postId = req.params.id;
    const userId = req.user.id;

    try {
        const result = await db.run(
            'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)',
            [postId, userId, content]
        );
        const comment = await db.get('SELECT c.*, u.username FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?', [result.lastID]);
        res.status(201).json(comment);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get Comments for a Post
router.get('/:id/comments', async (req, res) => {
    const db = req.app.locals.db;
    const postId = req.params.id;

    try {
        const comments = await db.all(`
            SELECT c.*, u.username, u.profile_pic
            FROM comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.post_id = ?
            ORDER BY c.created_at ASC
        `, [postId]);
        res.json(comments);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update Post Caption
router.put('/:id', authMiddleware, async (req, res) => {
    const { caption } = req.body;
    const db = req.app.locals.db;
    const postId = req.params.id;
    const userId = req.user.id;

    try {
        const post = await db.get('SELECT * FROM posts WHERE id = ?', [postId]);
        if (!post) return res.status(404).json({ error: 'Post not found' });
        if (post.user_id !== userId) return res.status(403).json({ error: 'Unauthorized to edit this post' });

        await db.run('UPDATE posts SET caption = ? WHERE id = ?', [caption, postId]);
        res.json({ message: 'Post updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete Post
router.delete('/:id', authMiddleware, async (req, res) => {
    const db = req.app.locals.db;
    const postId = req.params.id;
    const userId = req.user.id;

    try {
        const post = await db.get('SELECT * FROM posts WHERE id = ?', [postId]);
        if (!post) return res.status(404).json({ error: 'Post not found' });
        if (post.user_id !== userId) return res.status(403).json({ error: 'Unauthorized to delete this post' });

        await db.run('DELETE FROM posts WHERE id = ?', [postId]);
        res.json({ message: 'Post deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
