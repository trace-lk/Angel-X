const crypto = require("crypto");
const Otp = require("../models/Otp");

const OTP_TTL_MS = 5 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const MAX_RESENDS = 5;

const getHmacSecret = () => process.env.JWT_SECRET || "angelx-otp-dev-secret";

const generateOtpCode = () => String(crypto.randomInt(100000, 1000000));

const hashOtp = (email, purpose, otp) =>
    crypto
        .createHmac("sha256", getHmacSecret())
        .update(`${String(email).trim().toLowerCase()}:${purpose}:${String(otp).trim()}`)
        .digest("hex");

const hashToken = (token) =>
    crypto.createHash("sha256").update(String(token || "").trim()).digest("hex");

const constantTimeEqual = (left, right) => {
    const a = Buffer.from(String(left || ""), "utf8");
    const b = Buffer.from(String(right || ""), "utf8");
    if (a.length !== b.length || a.length === 0) return false;
    return crypto.timingSafeEqual(a, b);
};

const issueOtp = async ({ email, purpose }) => {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const now = new Date();

    const existing = await Otp.findOne({ email: normalizedEmail, purpose }).sort({ createdAt: -1 });
    if (existing && !existing.verified_at) {
        const elapsed = now.getTime() - new Date(existing.last_sent_at).getTime();
        if (elapsed < RESEND_COOLDOWN_MS) {
            return {
                cooldownRemaining: Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000),
            };
        }
        if (existing.expires_at > now && existing.resend_count >= MAX_RESENDS) {
            return { rateLimited: true };
        }
    }

    const nextResendCount = existing && !existing.verified_at && existing.expires_at > now
        ? existing.resend_count + 1
        : 0;

    await Otp.deleteMany({ email: normalizedEmail, purpose });

    const otp = generateOtpCode();
    const record = await Otp.create({
        email: normalizedEmail,
        purpose,
        otp_hash: hashOtp(normalizedEmail, purpose, otp),
        expires_at: new Date(now.getTime() + OTP_TTL_MS),
        attempts: 0,
        last_sent_at: now,
        resend_count: nextResendCount,
    });

    return { otp, record };
};

const verifyOtp = async ({ email, purpose, otp }) => {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const now = new Date();

    const record = await Otp.findOne({
        email: normalizedEmail,
        purpose,
        verified_at: null,
    }).sort({ createdAt: -1 });

    if (!record || record.expires_at <= now || record.attempts >= MAX_OTP_ATTEMPTS) {
        return { valid: false };
    }

    const candidateHash = hashOtp(normalizedEmail, purpose, otp);
    if (!constantTimeEqual(record.otp_hash, candidateHash)) {
        await Otp.updateOne(
            { _id: record._id, attempts: { $lt: MAX_OTP_ATTEMPTS } },
            { $inc: { attempts: 1 } }
        );
        return { valid: false };
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetExpiresAt = new Date(now.getTime() + RESET_TOKEN_TTL_MS);

    const updated = await Otp.findOneAndUpdate(
        {
            _id: record._id,
            verified_at: null,
            expires_at: { $gt: now },
            attempts: { $lt: MAX_OTP_ATTEMPTS },
        },
        {
            $set: {
                verified_at: now,
                reset_token_hash: hashToken(resetToken),
                reset_token_expires_at: resetExpiresAt,
                expires_at: resetExpiresAt,
            },
        },
        { new: true }
    );

    if (!updated) return { valid: false };
    return { valid: true, resetToken };
};

const consumeResetToken = async ({ email, resetToken }) => {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const now = new Date();
    const tokenHash = hashToken(resetToken);

    const consumed = await Otp.findOneAndUpdate(
        {
            email: normalizedEmail,
            purpose: "PASSWORD_RESET",
            reset_token_hash: tokenHash,
            reset_token_expires_at: { $gt: now },
        },
        {
            $set: {
                reset_token_hash: null,
                reset_token_expires_at: null,
            },
        },
        { new: true }
    );

    return Boolean(consumed);
};

module.exports = {
    OTP_TTL_MS,
    RESEND_COOLDOWN_MS,
    MAX_OTP_ATTEMPTS,
    MAX_RESENDS,
    generateOtpCode,
    hashOtp,
    hashToken,
    constantTimeEqual,
    issueOtp,
    verifyOtp,
    consumeResetToken,
};
