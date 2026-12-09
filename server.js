const path = require('path');
const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const connectDb = require('./config/db');
const authRoutes = require('./routes/auth_routes');
const taskRoutes = require('./routes/task.routes');
const adminRoutes = require('./routes/admin.routes');
const authMiddleware = require('./middleware/auth.middleware');

dotenv.config();

const app = express();
const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(cors({
    origin: clientOrigin,
    credentials: true
}));
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use((req, _res, next) => {
    req.body = req.body || {};
    next();
});
app.use('/uploads', authMiddleware, express.static(path.join(__dirname, 'uploads')));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/tasks', taskRoutes);
app.use('/api/v1/admin', adminRoutes);

// Keep the original API base URL available while the project transitions to v1.
app.use('/api/auth', authRoutes);

app.get('/', (_req, res) => {
    res.status(200).json({ message: 'PulseWorks AI API is running' });
});

app.use((error, _req, res, _next) => {
    console.error('Request error:', error.message);
    return res.status(500).json({ message: 'An unexpected server error occurred' });
});

const startServer = async () => {
    try {
        await connectDb();
        const port = process.env.PORT || 5000;
        app.listen(port, () => {
            console.log(`PulseWorks AI API is running on port ${port}`);
        });
    } catch (error) {
        console.error('Server startup failed:', error.message);
        process.exit(1);
    }
};

startServer();
