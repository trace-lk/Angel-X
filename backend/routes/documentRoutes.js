const express = require("express");

const {
    authenticate,
    authorizeRole,
    requireApproved,
} = require("../middleware/authMiddleware");

const upload = require("../middleware/upload");

const {
    uploadDocument,
    getMyDocuments,
    getAllDocuments,
    getDocument,
    signDocument,
    shareDocument,
    reviewDocument,
} = require("../Controllers/documentController");

const router = express.Router();

router.use(authenticate, requireApproved);

router.get("/mine", getMyDocuments);
router.get("/all", authorizeRole("TRACE ADMIN"), getAllDocuments);
router.post("/", authorizeRole("TRACE ADMIN"), upload.single("file"), uploadDocument);
router.get("/:id", getDocument);
router.put("/:id/sign", signDocument);
router.put("/:id/share", authorizeRole("TRACE ADMIN"), shareDocument);
router.put("/:id/review", authorizeRole("TRACE ADMIN"), reviewDocument);

module.exports = router;
