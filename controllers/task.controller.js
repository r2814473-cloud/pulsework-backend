const fs = require('fs/promises');
const path = require('path');
const Activity = require('../models/activity.model');
const Task = require('../models/task.model');

const allowedStatuses = ['todo', 'doing', 'done'];
const allowedPriorities = ['low', 'medium', 'high', 'urgent'];

const recordActivity = (message, taskId, userId, type) =>
    Activity.create({ message, task: taskId, user: userId, type });

const removeStoredFile = async (filename) => {
    const safeFilename = path.basename(filename);
    const filePath = path.join(__dirname, '..', 'uploads', safeFilename);

    try {
        await fs.unlink(filePath);
    } catch (error) {
        if (error.code !== 'ENOENT') {
            throw error;
        }
    }
};

const getTasks = async (req, res) => {
    try {
        const filter = {};
        const { status, priority } = req.query;

        if (status && status !== 'all') {
            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({ message: 'Invalid task status' });
            }
            filter.status = status;
        }

        if (priority) {
            if (!allowedPriorities.includes(priority)) {
                return res.status(400).json({ message: 'Invalid task priority' });
            }
            filter.priority = priority;
        }

        const tasks = await Task.find(filter)
            .populate('createdBy', 'name email')
            .sort({ updatedAt: -1 });
        return res.status(200).json({ tasks });
    } catch (error) {
        console.error('Get tasks error:', error.message);
        return res.status(500).json({ message: 'Unable to load tasks' });
    }
};

const createTask = async (req, res) => {
    try {
        const body = req.body || {};
        const title = typeof body.title === 'string' ? body.title.trim() : '';
        const description = typeof body.description === 'string' ? body.description : '';
        const status = body.status || 'todo';
        const priority = body.priority || 'medium';

        if (title.length < 3 || title.length > 120) {
            return res.status(400).json({ message: 'Title must be 3-120 characters' });
        }
        if (!allowedStatuses.includes(status) || !allowedPriorities.includes(priority)) {
            return res.status(400).json({ message: 'Invalid task status or priority' });
        }

        let dueDate = null;
        if (body.dueDate) {
            dueDate = new Date(body.dueDate);
            if (Number.isNaN(dueDate.getTime())) {
                return res.status(400).json({ message: 'Please enter a valid due date' });
            }
        }

        const task = await Task.create({
            title,
            description,
            status,
            priority,
            dueDate,
            createdBy: req.user.user_id
        });

        await recordActivity(`${req.user.name || 'A member'} created "${title}"`, task._id, req.user.user_id, 'created');
        return res.status(201).json({ task });
    } catch (error) {
        console.error('Create task error:', error.message);
        return res.status(500).json({ message: 'Unable to create task' });
    }
};

const getTask = async (req, res) => {
    try {
        const task = await Task.findById(req.params.id).populate('createdBy', 'name email');
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }
        return res.status(200).json({ task });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid task ID' });
        }
        console.error('Get task error:', error.message);
        return res.status(500).json({ message: 'Unable to load task' });
    }
};

const updateTask = async (req, res) => {
    try {
        const body = req.body || {};
        const updates = {};
        const allowedFields = ['title', 'description', 'status', 'priority', 'dueDate'];

        for (const field of allowedFields) {
            if (Object.prototype.hasOwnProperty.call(body, field)) {
                updates[field] = body[field];
            }
        }

        if (Object.prototype.hasOwnProperty.call(updates, 'title')) {
            if (typeof updates.title !== 'string') {
                return res.status(400).json({ message: 'Task title must be text' });
            }
            updates.title = updates.title.trim();
            if (updates.title.length < 3 || updates.title.length > 120) {
                return res.status(400).json({ message: 'Title must be 3-120 characters' });
            }
        }
        if (Object.prototype.hasOwnProperty.call(updates, 'description') && typeof updates.description !== 'string') {
            return res.status(400).json({ message: 'Task description must be text' });
        }
        if (updates.status && !allowedStatuses.includes(updates.status)) {
            return res.status(400).json({ message: 'Invalid task status' });
        }
        if (updates.priority && !allowedPriorities.includes(updates.priority)) {
            return res.status(400).json({ message: 'Invalid task priority' });
        }
        if (updates.dueDate) {
            updates.dueDate = new Date(updates.dueDate);
            if (Number.isNaN(updates.dueDate.getTime())) {
                return res.status(400).json({ message: 'Please enter a valid due date' });
            }
        }

        const previousTask = await Task.findById(req.params.id);
        if (!previousTask) {
            return res.status(404).json({ message: 'Task not found' });
        }

        const task = await Task.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true
        });
        const changedStatus = updates.status && updates.status !== previousTask.status;
        await recordActivity(
            changedStatus
                ? `Task "${task.title}" moved to ${task.status}`
                : `Task "${task.title}" was updated`,
            task._id,
            req.user.user_id,
            changedStatus ? 'status-changed' : 'updated'
        );
        return res.status(200).json({ task });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid task ID' });
        }
        console.error('Update task error:', error.message);
        return res.status(500).json({ message: 'Unable to update task' });
    }
};

const deleteTask = async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        await Promise.all(task.attachments.map((file) => removeStoredFile(file.filename)));
        await Task.findByIdAndDelete(req.params.id);
        return res.status(200).json({ message: 'Task deleted successfully' });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid task ID' });
        }
        console.error('Delete task error:', error.message);
        return res.status(500).json({ message: 'Unable to delete task' });
    }
};

const addAttachments = async (req, res) => {
    const uploadedFiles = req.files || [];
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            await Promise.all(uploadedFiles.map((file) => removeStoredFile(file.filename)));
            return res.status(404).json({ message: 'Task not found' });
        }

        const newAttachments = uploadedFiles.map((file) => ({
            originalName: file.originalname,
            filename: file.filename,
            mimeType: file.mimetype,
            size: file.size
        }));
        task.attachments.push(...newAttachments);
        await task.save();
        return res.status(201).json({ task });
    } catch (error) {
        await Promise.all(uploadedFiles.map((file) => removeStoredFile(file.filename)));
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid task ID' });
        }
        console.error('Upload attachment error:', error.message);
        return res.status(500).json({ message: 'Unable to save attachments' });
    }
};

const deleteAttachment = async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).json({ message: 'Task not found' });
        }

        const attachment = task.attachments.id(req.params.attachmentId);
        if (!attachment) {
            return res.status(404).json({ message: 'Attachment not found' });
        }

        await removeStoredFile(attachment.filename);
        attachment.deleteOne();
        await task.save();
        return res.status(200).json({ task });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ message: 'Invalid task or attachment ID' });
        }
        console.error('Delete attachment error:', error.message);
        return res.status(500).json({ message: 'Unable to remove attachment' });
    }
};

const getActivity = async (_req, res) => {
    try {
        const activity = await Activity.find()
            .populate('user', 'name')
            .populate('task', 'title')
            .sort({ createdAt: -1 })
            .limit(20);
        return res.status(200).json({ activity });
    } catch (error) {
        console.error('Get activity error:', error.message);
        return res.status(500).json({ message: 'Unable to load activity' });
    }
};

module.exports = {
    getTasks,
    createTask,
    getTask,
    updateTask,
    deleteTask,
    addAttachments,
    deleteAttachment,
    getActivity
};
