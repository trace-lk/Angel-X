const express = require("express");

const { authenticate, requireApproved } = require("../middleware/authMiddleware");
const { getMyCohorts, getMyCohortById } = require("../Controllers/cohortController");

const router = express.Router();

router.use(authenticate, requireApproved);

router.get("/", getMyCohorts);
router.get("/:id", getMyCohortById);

module.exports = router;
