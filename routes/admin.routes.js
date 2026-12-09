const express = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const adminMiddleware = require('../middleware/admin.middleware');
const { getUsers } = require('../controllers/admin.controller');

const router = express.Router();

router.get('/users', authMiddleware, adminMiddleware, getUsers);

module.exports = router;
