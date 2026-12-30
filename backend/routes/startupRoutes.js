const express = require("express");

const {
    authenticate,
    authorizeRole,
    requireApproved,
} = require("../middleware/authMiddleware");

const {
    getStartups,
    getStartupApplicantDirectory,
    getStartupDirectory,
    getStartupById,
    updateStartupAdmin,
} = require("../Controllers/startupController");
const upload = require("../middleware/upload");
const {
    getMyPitches,
    getMyInvestmentSuccess,
    updateMyInvestmentSuccess,
    submitPitch,
    getMyEvaluation,
    replyToEvaluation,
} = require("../Controllers/startupProgrammeController");

const router = express.Router();

router.use(authenticate, requireApproved);

router.get("/", authorizeRole("TRACE ADMIN"), getStartups);
router.get("/applicants", authorizeRole("STARTUP"), getStartupApplicantDirectory);
router.get("/directory", authorizeRole("INVESTOR", "STARTUP"), getStartupDirectory);
router.get("/pitches/mine", authorizeRole("STARTUP"), getMyPitches);
router.get("/investment-success", authorizeRole("STARTUP"), getMyInvestmentSuccess);
router.put("/investment-success", authorizeRole("STARTUP"), updateMyInvestmentSuccess);
router.post("/pitches", authorizeRole("STARTUP"), upload.single("file"), submitPitch);
router.get("/evaluation/mine", authorizeRole("STARTUP"), getMyEvaluation);
router.put("/evaluation/reply", authorizeRole("STARTUP"), replyToEvaluation);
router.get("/:id", getStartupById);
router.put("/:id", authorizeRole("TRACE ADMIN"), updateStartupAdmin);

module.exports = router;
