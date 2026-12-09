const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
    {
        message: { type: String, required: true },
        task: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Task',
            default: null
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'UserCollection',
            required: true
        },
        type: {
            type: String,
            enum: ['created', 'updated', 'status-changed'],
            default: 'created'
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model('Activity', activitySchema);
