const express = require("express");

const {
    authenticate,
    authorizeRole,
    requireApproved,
} = require("../middleware/authMiddleware");

const {
    getMyNotifications,
    markAsRead,
    markAllAsRead,
    sendBroadcastNotification,
} = require("../Controllers/notificationController");

const router = express.Router();

router.use(authenticate, requireApproved);

router.get("/", getMyNotifications);
router.put("/read-all", markAllAsRead);
router.put("/:id/read", markAsRead);
router.post("/broadcast", authorizeRole("TRACE ADMIN"), sendBroadcastNotification);

module.exports = router;
