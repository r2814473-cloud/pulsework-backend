const express = require('express');
const authMiddleware = require('../middleware/auth.middleware');
const { upload, handleUploadError } = require('../middleware/upload.middleware');
const {
    getTasks,
    createTask,
    getTask,
    updateTask,
    deleteTask,
    addAttachments,
    deleteAttachment,
    getActivity
} = require('../controllers/task.controller');

const router = express.Router();

router.use(authMiddleware);
router.get('/', getTasks);
router.post('/', createTask);
router.get('/activity', getActivity);
router.get('/:id', getTask);
router.patch('/:id', updateTask);
router.delete('/:id', deleteTask);
router.post('/:id/attachments', upload.array('files', 5), handleUploadError, addAttachments);
router.delete('/:id/attachments/:attachmentId', deleteAttachment);

module.exports = router;
