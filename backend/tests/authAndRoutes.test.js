const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test_secret_key_for_unit_tests_32chars";

const User = require("../models/User");
const { authenticate, authorizeRole } = require("../middleware/authMiddleware");

const createMockRes = () => {
    const res = {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        },
    };
    return res;
};

test("all backend route modules load cleanly", () => {
    const routesDir = path.join(__dirname, "..", "routes");
    const files = fs.readdirSync(routesDir).filter((file) => file.endsWith(".js"));
    assert.ok(files.length >= 13);
    for (const file of files) {
        const loaded = require(path.join(routesDir, file));
        assert.equal(typeof loaded, "function", `${file} should export an Express router`);
    }
});

test("User schema initializes token_version to 0 and account_status to PENDING", () => {
    const user = new User({
        email: "founder@example.com",
        password_hash: "hashed",
        role: "STARTUP",
    });
    assert.equal(user.token_version, 0);
    assert.equal(user.account_status, "PENDING");
});

test("authenticate rejects missing or invalid bearer tokens", async () => {
    const reqMissing = { headers: {} };
    const resMissing = createMockRes();
    let nextCalled = false;
    await authenticate(reqMissing, resMissing, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(resMissing.statusCode, 401);

    const reqBad = { headers: { authorization: "Bearer invalid.jwt.token" } };
    const resBad = createMockRes();
    await authenticate(reqBad, resBad, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(resBad.statusCode, 401);
});

test("authenticate rejects revoked token_version and accepts matching token_version", async () => {
    const originalFindById = User.findById;
    try {
        User.findById = () => ({
            select: async () => ({ _id: "u1", token_version: 2, account_status: "APPROVED" }),
        });

        const staleToken = jwt.sign({ id: "u1", role: "STARTUP", tv: 1 }, process.env.JWT_SECRET);
        const reqStale = { headers: { authorization: `Bearer ${staleToken}` } };
        const resStale = createMockRes();
        let nextCalled = false;
        await authenticate(reqStale, resStale, () => { nextCalled = true; });
        assert.equal(nextCalled, false);
        assert.equal(resStale.statusCode, 401);

        const freshToken = jwt.sign({ id: "u1", role: "STARTUP", tv: 2 }, process.env.JWT_SECRET);
        const reqFresh = { headers: { authorization: `Bearer ${freshToken}` } };
        const resFresh = createMockRes();
        await authenticate(reqFresh, resFresh, () => { nextCalled = true; });
        assert.equal(nextCalled, true);
        assert.equal(reqFresh.user.id, "u1");

        const missingTvToken = jwt.sign({ id: "u1", role: "STARTUP" }, process.env.JWT_SECRET);
        const reqMissingTv = { headers: { authorization: `Bearer ${missingTvToken}` } };
        const resMissingTv = createMockRes();
        let missingTvNext = false;
        await authenticate(reqMissingTv, resMissingTv, () => { missingTvNext = true; });
        assert.equal(missingTvNext, false);
        assert.equal(resMissingTv.statusCode, 401);

        User.findById = () => ({
            select: async () => ({ _id: "u1", role: "STARTUP", token_version: 2, account_status: "SUSPENDED" }),
        });
        const reqSuspended = { headers: { authorization: `Bearer ${freshToken}` } };
        const resSuspended = createMockRes();
        let suspendedNext = false;
        await authenticate(reqSuspended, resSuspended, () => { suspendedNext = true; });
        assert.equal(suspendedNext, false);
        assert.equal(resSuspended.statusCode, 401);
    } finally {
        User.findById = originalFindById;
    }
});

test("authorizeRole enforces role permissions with clean message", () => {
    const guard = authorizeRole("TRACE ADMIN");
    const resDenied = createMockRes();
    let nextCalled = false;
    guard({ user: { role: "INVESTOR" } }, resDenied, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(resDenied.statusCode, 403);
    assert.equal(resDenied.body.message, "You do not have permission to access this resource");

    const resAllowed = createMockRes();
    guard({ user: { role: "TRACE ADMIN" } }, resAllowed, () => { nextCalled = true; });
    assert.equal(nextCalled, true);
});

const Otp = require("../models/Otp");
const {
    generateOtpCode,
    hashOtp,
    constantTimeEqual,
    issueOtp,
    verifyOtp,
    consumeResetToken,
} = require("../services/otpService");

test("generateOtpCode creates 6-digit numeric codes and hashOtp is deterministic per email/purpose", () => {
    const code = generateOtpCode();
    assert.match(code, /^\d{6}$/);
    const h1 = hashOtp("User@Example.com", "PASSWORD_RESET", code);
    const h2 = hashOtp("user@example.com", "PASSWORD_RESET", code);
    const h3 = hashOtp("user@example.com", "EMAIL_VERIFICATION", code);
    assert.equal(h1, h2);
    assert.notEqual(h1, h3);
    assert.equal(constantTimeEqual(h1, h2), true);
    assert.equal(constantTimeEqual(h1, h3), false);
});

test("issueOtp enforces 60-second resend cooldown", async () => {
    const origFindOne = Otp.findOne;
    const origDeleteMany = Otp.deleteMany;
    const origCreate = Otp.create;
    try {
        Otp.findOne = () => ({
            sort: async () => ({
                verified_at: null,
                last_sent_at: new Date(Date.now() - 10 * 1000),
                expires_at: new Date(Date.now() + 240 * 1000),
                resend_count: 0,
            }),
        });
        const cooled = await issueOtp({ email: "user@example.com", purpose: "PASSWORD_RESET" });
        assert.ok(cooled.cooldownRemaining > 0 && cooled.cooldownRemaining <= 60);

        Otp.findOne = () => ({
            sort: async () => null,
        });
        Otp.deleteMany = async () => ({ deletedCount: 0 });
        Otp.create = async (doc) => ({ _id: "otp1", ...doc });
        const fresh = await issueOtp({ email: "user@example.com", purpose: "PASSWORD_RESET" });
        assert.match(fresh.otp, /^\d{6}$/);
        assert.equal(fresh.record._id, "otp1");
    } finally {
        Otp.findOne = origFindOne;
        Otp.deleteMany = origDeleteMany;
        Otp.create = origCreate;
    }
});

test("verifyOtp rejects expired or max-attempted OTPs, increments on mismatch, and issues single-use resetToken", async () => {
    const origFindOne = Otp.findOne;
    const origUpdateOne = Otp.updateOne;
    const origFindOneAndUpdate = Otp.findOneAndUpdate;
    try {
        const otp = "482910";
        const validHash = hashOtp("user@example.com", "PASSWORD_RESET", otp);

        // Expired OTP
        Otp.findOne = () => ({
            sort: async () => ({
                _id: "otp1",
                otp_hash: validHash,
                expires_at: new Date(Date.now() - 1000),
                attempts: 0,
            }),
        });
        assert.deepEqual(await verifyOtp({ email: "user@example.com", purpose: "PASSWORD_RESET", otp }), { valid: false });

        // Max attempts reached
        Otp.findOne = () => ({
            sort: async () => ({
                _id: "otp1",
                otp_hash: validHash,
                expires_at: new Date(Date.now() + 60000),
                attempts: 5,
            }),
        });
        assert.deepEqual(await verifyOtp({ email: "user@example.com", purpose: "PASSWORD_RESET", otp }), { valid: false });

        // Wrong code increments attempts
        let incremented = false;
        Otp.findOne = () => ({
            sort: async () => ({
                _id: "otp1",
                otp_hash: validHash,
                expires_at: new Date(Date.now() + 60000),
                attempts: 0,
            }),
        });
        Otp.updateOne = async () => { incremented = true; };
        const wrong = await verifyOtp({ email: "user@example.com", purpose: "PASSWORD_RESET", otp: "000000" });
        assert.equal(wrong.valid, false);
        assert.equal(incremented, true);

        // Valid code issues resetToken and consumeResetToken consumes it once
        Otp.findOneAndUpdate = async () => ({ _id: "otp1" });
        const ok = await verifyOtp({ email: "user@example.com", purpose: "PASSWORD_RESET", otp });
        assert.equal(ok.valid, true);
        assert.equal(typeof ok.resetToken, "string");
        assert.ok(ok.resetToken.length >= 32);

        const consumedFirst = await consumeResetToken({ email: "user@example.com", resetToken: ok.resetToken });
        assert.equal(consumedFirst, true);
        Otp.findOneAndUpdate = async () => null;
        const consumedSecond = await consumeResetToken({ email: "user@example.com", resetToken: ok.resetToken });
        assert.equal(consumedSecond, false);
    } finally {
        Otp.findOne = origFindOne;
        Otp.updateOne = origUpdateOne;
        Otp.findOneAndUpdate = origFindOneAndUpdate;
    }
});
