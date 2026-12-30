const express = require("express");
const { authenticate, authorizeRole, requireApproved } = require("../middleware/authMiddleware");
const {
    getMyOpportunities,
    getAllOpportunities,
    addProgressUpdate,
} = require("../Controllers/opportunityController");

const router = express.Router();
router.use(authenticate, requireApproved);
router.get("/mine", authorizeRole("STARTUP", "INVESTOR"), getMyOpportunities);
router.get("/", authorizeRole("TRACE ADMIN"), getAllOpportunities);
router.post("/:id/updates", authorizeRole("STARTUP", "INVESTOR", "TRACE ADMIN"), addProgressUpdate);

module.exports = router;
