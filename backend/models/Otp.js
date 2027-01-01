const mongoose = require("mongoose");

const otpSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            index: true,
        },
        purpose: {
            type: String,
            enum: ["EMAIL_VERIFICATION", "PASSWORD_RESET"],
            required: true,
        },
        otp_hash: {
            type: String,
            required: true,
        },
        expires_at: {
            type: Date,
            required: true,
        },
        attempts: {
            type: Number,
            default: 0,
        },
        last_sent_at: {
            type: Date,
            required: true,
        },
        resend_count: {
            type: Number,
            default: 0,
        },
        verified_at: {
            type: Date,
            default: null,
        },
        reset_token_hash: {
            type: String,
            default: null,
        },
        reset_token_expires_at: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

otpSchema.index({ email: 1, purpose: 1 });
otpSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("Otp", otpSchema);
