const express = require("express");

const {
    authenticate,
    authorizeRole,
    requireApproved,
} = require("../middleware/authMiddleware");

const upload = require("../middleware/upload");

const {
    createEvent,
    updateEvent,
    cancelEvent,
    completeEvent,
    getPublicEvents,
    getPublicEventById,
    getEvents,
    getEvent,
    getMyEvents,
    registerForEvent,
    addEventMaterials,
    notifyParticipants,
} = require("../Controllers/eventController");

const router = express.Router();

router.get("/public", getPublicEvents);
router.get("/public/:id", getPublicEventById);
router.get("/", authenticate, requireApproved, getEvents);
router.get("/mine", authenticate, requireApproved, getMyEvents);
router.post("/", authenticate, requireApproved, authorizeRole("TRACE ADMIN"), upload.single("image"), createEvent);
router.get("/:id", authenticate, requireApproved, getEvent);
router.put("/:id", authenticate, requireApproved, authorizeRole("TRACE ADMIN"), upload.single("image"), updateEvent);
router.put("/:id/cancel", authenticate, requireApproved, authorizeRole("TRACE ADMIN"), cancelEvent);
router.put("/:id/complete", authenticate, requireApproved, authorizeRole("TRACE ADMIN"), completeEvent);
router.put("/:id/materials", authenticate, requireApproved, authorizeRole("TRACE ADMIN"), addEventMaterials);
router.post("/:id/notify", authenticate, requireApproved, authorizeRole("TRACE ADMIN"), notifyParticipants);
router.post("/:id/register", authenticate, requireApproved, authorizeRole("STARTUP", "INVESTOR"), registerForEvent);

module.exports = router;
