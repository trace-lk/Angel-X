const mongoose =  require ('mongoose');
const userSchema = new mongoose.Schema(
    {
        email:{
        type:String,
        required:true,
        unique:true,
        lowercase:true,
        trim:true,
        },

        password_hash: {
            type: String,
            required: true,
        },
        role: {
            type: String,
            enum: ['STARTUP','INVESTOR','TRACE ADMIN'],
            required: true,
        },

        account_status: {
            type: String,
            enum: ['PENDING','APPROVED','REJECTED','SUSPENDED'],
            default: 'PENDING',
        },

        last_login: {
            type: Date,
        },
        application_message: String,
        application_reply: String,
        application_replied_at: Date,

        reset_token: String,
        reset_token_expires: Date,
        password_changed_at: Date,
        token_version: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("User",userSchema);
