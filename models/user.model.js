const mongoose = require('mongoose');

const user_schema = new mongoose.Schema({
    name:{
        type: String,
        required: [true, "Please enter your name"],
    },
    email:{
        type: String,
        required: [true, "Please enter your email"],
        unique: true,
        lowercase: true,
        trim: true,
    },
    password: {
        type: String,
        required: [true, "Please enter your password"],
    },
    role: {
        type: String,
        enum: ['member', 'admin'],
        default: 'member',
    },
},  {timestamps:true});


const UserCollection =mongoose.model("UserCollection",user_schema);

module.exports = UserCollection;