const express = require('express');

const router = express.Router();

const authMiddleware = require('../middleware/auth.middleware');
const {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser
} = require('../controllers/auth_controller');

router.post('/signup', registerUser);
router.post('/login', loginUser);
router.post('/logout', authMiddleware, logoutUser);
router.get('/me', authMiddleware, getCurrentUser);

// Keep the original registration URL working for existing API exercises.
router.post('/register', registerUser);

module.exports = router;