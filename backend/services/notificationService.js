const Notification = require("../models/Notification");
const AdminActivity = require("../models/AdminActivity");

const notifyUser = async ({ user, title, message, notification_type, related_id }) => {
    return Notification.create({
        user,
        title,
        message,
        notification_type,
        related_id,
    });
};

const notifyUsers = async (userIds, { title, message, notification_type, related_id }) => {
    const unique = [...new Set(userIds.map((id) => String(id)))];

    return Notification.insertMany(
        unique.map((user) => ({
            user,
            title,
            message,
            notification_type,
            related_id,
        }))
    );
};

const logAdminActivity = async ({ admin, action, details, related_id }) => {
    try {
        await AdminActivity.create({ admin, action, details, related_id });
    } catch (error) {
        console.error("Failed to log admin activity:", error.message);
    }
};

module.exports = {
    notifyUser,
    notifyUsers,
    logAdminActivity,
};
