const express = require("express");

const {
    authenticate,
    authorizeRole,
    requireApproved,
} = require("../middleware/authMiddleware");

const upload = require("../middleware/upload");

const {
    createInquiry,
    getMyInquiries,
    getAllInquiries,
    getInquiry,
    respondToInquiry,
    updateInquiryStatus,
    shareInquiryWithInvestors,
    rejectInquiryWithFeedback,
    getSharedInquiries,
    respondAsInvestor,
} = require("../Controllers/inquiryController");

const router = express.Router();

router.use(authenticate, requireApproved);

router.get("/mine", getMyInquiries);
router.get("/shared", authorizeRole("INVESTOR", "TRACE ADMIN"), getSharedInquiries);
router.get("/", authorizeRole("TRACE ADMIN"), getAllInquiries);
router.post("/", upload.single("attachment"), createInquiry);
router.get("/:id", getInquiry);
router.put("/:id/respond", authorizeRole("TRACE ADMIN"), respondToInquiry);
router.put("/:id/share", authorizeRole("TRACE ADMIN"), shareInquiryWithInvestors);
router.put("/:id/reject", authorizeRole("TRACE ADMIN"), rejectInquiryWithFeedback);
router.post("/:id/investor-respond", authorizeRole("INVESTOR"), respondAsInvestor);
router.put("/:id/status", authorizeRole("TRACE ADMIN"), updateInquiryStatus);

module.exports = router;
