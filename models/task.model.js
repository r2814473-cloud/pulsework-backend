const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema(
    {
        originalName: { type: String, required: true },
        filename: { type: String, required: true },
        mimeType: { type: String, required: true },
        size: { type: Number, required: true },
        uploadedAt: { type: Date, default: Date.now }
    },
    { _id: true }
);

const taskSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            minlength: 3,
            maxlength: 120,
            trim: true
        },
        description: { type: String, default: '', trim: true },
        status: {
            type: String,
            enum: ['todo', 'doing', 'done'],
            default: 'todo'
        },
        priority: {
            type: String,
            enum: ['low', 'medium', 'high', 'urgent'],
            default: 'medium'
        },
        dueDate: { type: Date, default: null },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'UserCollection',
            required: true
        },
        attachments: { type: [attachmentSchema], default: [] }
    },
    { timestamps: true }
);

module.exports = mongoose.model('Task', taskSchema);
