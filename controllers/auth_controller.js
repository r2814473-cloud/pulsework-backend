const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

const cookieOptions = () => ({
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000
});

const createToken = (user) =>
    jwt.sign(
        {
            user_id: user._id.toString(),
            name: user.name,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
    );

const registerUser = async (req, res) => {
    try {
        const body = req.body || {};
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const password = typeof body.password === 'string' ? body.password : '';

        if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
            return res.status(400).json({
                message: 'Enter your name, a valid email, and a password with at least 8 characters'
            });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ message: 'An account with this email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({ name, email, password: hashedPassword, role: 'member' });
        res.cookie('token', createToken(user), cookieOptions());

        return res.status(201).json({
            message: 'Account created successfully',
            user: { id: user._id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: 'An account with this email already exists' });
        }
        console.error('Signup error:', error.message);
        return res.status(500).json({ message: 'Unable to create your account' });
    }
};

const loginUser = async (req, res) => {
    try {
        const body = req.body || {};
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const password = typeof body.password === 'string' ? body.password : '';

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const user = await User.findOne({ email });
        const passwordIsValid = user && await bcrypt.compare(password, user.password);
        if (!passwordIsValid) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        res.cookie('token', createToken(user), cookieOptions());
        return res.status(200).json({
            message: 'Login successful',
            user: { id: user._id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        console.error('Login error:', error.message);
        return res.status(500).json({ message: 'Unable to log in' });
    }
};

const logoutUser = (_req, res) => {
    res.clearCookie('token', cookieOptions());
    return res.status(200).json({ message: 'Logout successful' });
};

const getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.user.user_id).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User account not found' });
        }
        return res.status(200).json({ user });
    } catch (error) {
        console.error('Get current user error:', error.message);
        return res.status(500).json({ message: 'Unable to load your profile' });
    }
};

module.exports = { registerUser, loginUser, logoutUser, getCurrentUser };
