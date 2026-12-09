const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../models/user.model');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const email = (process.argv[2] || '').trim().toLowerCase();

const makeAdmin = async () => {
    if (!email) {
        throw new Error('Usage: npm run make-admin -- person@example.com');
    }
    if (!process.env.MONGO_URL) {
        throw new Error('MONGO_URL is missing from server/.env');
    }

    await mongoose.connect(process.env.MONGO_URL);
    const user = await User.findOneAndUpdate(
        { email },
        { role: 'admin' },
        { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
        throw new Error(`No account was found for ${email}. Sign up first.`);
    }

    console.log(`${user.email} now has the admin role.`);
};

makeAdmin()
    .catch((error) => {
        console.error('Could not promote user:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });
