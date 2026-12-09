const crypto = require('crypto');
const path = require('path');
const multer = require('multer');

const uploadsFolder = path.join(__dirname, '..', 'uploads');

const storage = multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadsFolder),
    filename: (_req, file, callback) => {
        const extension = file.mimetype === 'image/png' ? '.png' : '.jpg';
        callback(null, `${crypto.randomUUID()}${extension}`);
    }
});

const upload = multer({
    storage,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 5
    },
    fileFilter: (_req, file, callback) => {
        if (!['image/png', 'image/jpeg'].includes(file.mimetype)) {
            return callback(new Error('Only PNG and JPG images are allowed'));
        }

        callback(null, true);
    }
});

const handleUploadError = (error, _req, res, next) => {
    if (!error) {
        return next();
    }

    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Each file must be 5 MB or smaller' });
    }

    if (error instanceof multer.MulterError) {
        return res.status(400).json({ message: error.message });
    }

    return res.status(400).json({ message: error.message });
};

module.exports = { upload, handleUploadError };
