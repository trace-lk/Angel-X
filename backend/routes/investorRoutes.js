const express = require("express");

const {
    authenticate,
    authorizeRole,
    requireApproved,
} = require("../middleware/authMiddleware");

const {
    getInvestors,
    getInvestorDirectory,
    getInvestorById,
    updateInvestorAdmin,
} = require("../Controllers/investorController");

const router = express.Router();

router.use(authenticate, requireApproved);

router.get("/", authorizeRole("TRACE ADMIN"), getInvestors);
router.get("/directory", authorizeRole("TRACE ADMIN"), getInvestorDirectory);
router.get("/:id", getInvestorById);
router.put("/:id", authorizeRole("TRACE ADMIN"), updateInvestorAdmin);

module.exports = router;
