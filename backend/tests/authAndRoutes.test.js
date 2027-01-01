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
