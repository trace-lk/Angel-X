const express = require("express");

const {
    authenticate,
    authorizeRole,
    requireApproved,
} = require("../middleware/authMiddleware");

const {
    createInvestment,
    updateInvestment,
    getAllInvestments,
    getMyInvestments,
} = require("../Controllers/investmentController");

const router = express.Router();

router.use(authenticate, requireApproved);

router.get("/mine", authorizeRole("STARTUP", "INVESTOR"), getMyInvestments);
router.get("/", authorizeRole("TRACE ADMIN"), getAllInvestments);
router.post("/", authorizeRole("TRACE ADMIN"), createInvestment);
router.put("/:id", authorizeRole("TRACE ADMIN"), updateInvestment);

module.exports = router;
