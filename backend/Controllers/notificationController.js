const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const User = require("../models/User");
const Startup = require("../models/Startup");
const Investor = require("../models/Investor");
const Cohort = require("../models/Cohort");
const EventParticipant = require("../models/EventsParticipant");
const { notifyUsers, logAdminActivity } = require("../services/notificationService");

const getMyNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 });

        return res.json({ success: true, data: notifications });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve notifications" });
    }
};

const markAsRead = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid notification ID" });
        }

        const notification = await Notification.findOneAndUpdate(
            { _id: id, user: req.user.id },
            { is_read: true },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({ success: false, message: "Notification not found" });
        }

        return res.json({ success: true, data: notification });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to update notification" });
    }
};

const markAllAsRead = async (req, res) => {
    try {
        await Notification.updateMany({ user: req.user.id, is_read: false }, { is_read: true });

        return res.json({ success: true, message: "All notifications marked as read" });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to update notifications" });
    }
};

const resolveTargetUserIds = async (target_type, target_id) => {
    switch (target_type) {
        case "ALL_STARTUPS": {
            const users = await User.find({ role: "STARTUP", account_status: "APPROVED" }).select("_id");
            return users.map((u) => u._id);
        }
        case "ALL_INVESTORS": {
            const users = await User.find({ role: "INVESTOR", account_status: "APPROVED" }).select("_id");
            return users.map((u) => u._id);
        }
        case "COHORT": {
            const cohort = await Cohort.findById(target_id).populate("startups").populate("investors");
            if (!cohort) return [];
            const startupUsers = cohort.startups.map((s) => s.user);
            const investorUsers = cohort.investors.map((i) => i.user);
            return [...startupUsers, ...investorUsers];
        }
        case "STARTUP": {
            const startup = await Startup.findById(target_id);
            return startup ? [startup.user] : [];
        }
        case "INVESTOR": {
            const investor = await Investor.findById(target_id);
            return investor ? [investor.user] : [];
        }
        case "EVENT": {
            const participants = await EventParticipant.find({ event: target_id }).select("user");
            return participants.map((p) => p.user);
        }
        default:
            return [];
    }
};

const sendBroadcastNotification = async (req, res) => {
    try {
        const { target_type, target_id, title, message, notification_type } = req.body;

        if (!target_type || !title || !message) {
            return res.status(400).json({
                success: false,
                message: "target_type, title and message are required",
            });
        }

        const userIds = await resolveTargetUserIds(target_type, target_id);

        if (userIds.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No recipients found for the selected target",
            });
        }

        await notifyUsers(userIds, {
            title,
            message,
            notification_type: notification_type || "SYSTEM",
        });

        await logAdminActivity({
            admin: req.user.id,
            action: "SENT_NOTIFICATION",
            details: `${target_type} (${userIds.length} recipients): ${title}`,
        });

        return res.status(201).json({
            success: true,
            message: `Notification sent to ${userIds.length} recipient(s)`,
        });
    } catch (error) {
        console.error("Failed to send notification:", error);

        return res.status(500).json({ success: false, message: "Failed to send notification" });
    }
};

module.exports = {
    getMyNotifications,
    markAsRead,
    markAllAsRead,
    sendBroadcastNotification,
};
