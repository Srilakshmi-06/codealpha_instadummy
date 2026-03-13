require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const { initDB } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const userRoutes = require('./routes/users');

app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/users', userRoutes);

// Static files (MOVE AFTER API ROUTES)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, '../frontend')));

// API 404 Handler (JSON for everything under /api)
app.use('/api', (req, res) => {
    console.log(`API 404: ${req.method} ${req.originalUrl}`);
    res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
});

// Global Error Handler (CRITICAL for avoiding HTML error pages)
app.use((err, req, res, next) => {
    console.error('SERVER ERROR:', err);
    if (req.path.startsWith('/api')) {
        return res.status(500).json({ error: 'Internal Server Error', message: err.message });
    }
    res.status(500).send('<h1>Something went wrong!</h1><p>' + err.message + '</p>');
});

// Initialize DB and Start Server
initDB().then(db => {
    app.locals.db = db;
    app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
    });
}).catch(err => {
    console.error('Failed to initialize database:', err);
});
