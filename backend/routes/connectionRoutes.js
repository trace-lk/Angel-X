const express = require("express");

const {
    authenticate,
    authorizeRole,
    requireApproved,
} = require("../middleware/authMiddleware");

const {
    getConnections,
    getMyConnections,
    createConnectionRequest,
    getAllConnections,
    approveConnection,
    rejectConnection,
    recordStartupConsent,
    requestInvestorContact,
} = require("../Controllers/connectionController");

const router = express.Router();

router.use(authenticate, requireApproved);

router.get("/mine", getMyConnections);
router.get("/all", authorizeRole("TRACE ADMIN"), getAllConnections);
router.post("/", authorizeRole("INVESTOR", "STARTUP"), createConnectionRequest);
router.put("/:id/consent", authorizeRole("STARTUP"), recordStartupConsent);
router.put("/:id/contact-request", authorizeRole("STARTUP"), requestInvestorContact);
router.put("/:id/approve", authorizeRole("TRACE ADMIN"), approveConnection);
router.put("/:id/reject", authorizeRole("TRACE ADMIN"), rejectConnection);
router.get("/:id", getConnections);

module.exports = router;
