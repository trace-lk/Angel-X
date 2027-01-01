const mongoose = require("mongoose");
const Inquiry = require("../models/Inquiry");
const User = require("../models/User");
const Startup = require("../models/Startup");
const Investor = require("../models/Investor");
const { notifyUser, notifyUsers, logAdminActivity } = require("../services/notificationService");
const { sendEmail } = require("../services/emailService");

const escapeHtml = (value) => String(value || "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character]));

const createInquiry = async (req, res) => {
    try {
        const { category, subject, message } = req.body;

        if (!subject || !message) {
            return res.status(400).json({
                success: false,
                message: "Subject and message are required",
            });
        }

        const inquiry = await Inquiry.create({
            user: req.user.id,
            category,
            subject,
            message,
            attachment_url: req.file ? `/uploads/${req.file.filename}` : undefined,
            attachment_name: req.file ? req.file.originalname : undefined,
        });

        const admins = await User.find({ role: "TRACE ADMIN", account_status: "APPROVED" }).select("_id");
        await notifyUsers(admins.map((admin) => admin._id), {
            title: "New Member Inquiry",
            message: `New inquiry "${subject}" was submitted for TRACE review.`,
            notification_type: "INQUIRY",
            related_id: inquiry._id,
        });

        return res.status(201).json({
            success: true,
            message: "Your inquiry has been submitted",
            data: inquiry,
        });
    } catch (error) {
        console.error("Failed to create inquiry:", error);

        return res.status(500).json({ success: false, message: "Failed to submit inquiry" });
    }
};

const getMyInquiries = async (req, res) => {
    try {
        const inquiries = await Inquiry.find({ user: req.user.id }).sort({ createdAt: -1 });

        return res.json({ success: true, data: inquiries });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve inquiries" });
    }
};

const getAllInquiries = async (req, res) => {
    try {
        const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
        const filter = status ? { status } : {};

        const inquiries = await Inquiry.find(filter)
            .populate("user", "email role")
            .sort({ createdAt: -1 });

        return res.json({ success: true, data: inquiries });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve inquiries" });
    }
};

const getInquiry = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid inquiry ID" });
        }

        const inquiry = await Inquiry.findById(id).populate("user", "email role");

        if (!inquiry) {
            return res.status(404).json({ success: false, message: "Inquiry not found" });
        }

        const isOwner = String(inquiry.user._id) === String(req.user.id);
        const isAdmin = req.user.role === "TRACE ADMIN";
        const isSharedInvestor = req.user.role === "INVESTOR" && inquiry.shared_with_investors;

        if (!isOwner && !isAdmin && !isSharedInvestor) {
            return res.status(403).json({ success: false, message: "You do not have permission to view this inquiry" });
        }

        return res.json({ success: true, data: inquiry });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve inquiry" });
    }
};

const respondToInquiry = async (req, res) => {
    try {
        const { id } = req.params;
        const { message, status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid inquiry ID" });
        }

        if (!message) {
            return res.status(400).json({ success: false, message: "Response message is required" });
        }

        const inquiry = await Inquiry.findById(id).populate("user", "email role");

        if (!inquiry) {
            return res.status(404).json({ success: false, message: "Inquiry not found" });
        }

        inquiry.responses.push({
            message,
            responded_by: req.user.id,
        });
        inquiry.status = status || "RESPONDED";
        inquiry.assigned_admin = req.user.id;
        await inquiry.save();

        await notifyUser({
            user: inquiry.user._id,
            title: "TRACE Responded to Your Inquiry",
            message: `Your inquiry "${inquiry.subject}" has received a response.`,
            notification_type: "INQUIRY",
            related_id: inquiry._id,
        });

        try {
            await sendEmail({
                to: inquiry.user.email,
                subject: `TRACE Angel X - Re: ${inquiry.subject}`,
                html: `<p>${escapeHtml(message)}</p>`,
            });
        } catch (emailError) {
            console.error("Failed to send inquiry response email:", emailError);
        }

        await logAdminActivity({
            admin: req.user.id,
            action: "RESPONDED_TO_INQUIRY",
            details: inquiry.subject,
            related_id: inquiry._id,
        });

        return res.json({ success: true, message: "Response sent", data: inquiry });
    } catch (error) {
        console.error("Failed to respond to inquiry:", error);

        return res.status(500).json({ success: false, message: "Failed to respond to inquiry" });
    }
};

const updateInquiryStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid inquiry ID" });
        }

        const inquiry = await Inquiry.findByIdAndUpdate(id, { status }, { new: true });

        if (!inquiry) {
            return res.status(404).json({ success: false, message: "Inquiry not found" });
        }

        return res.json({ success: true, message: "Inquiry status updated", data: inquiry });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to update inquiry status" });
    }
};

const shareInquiryWithInvestors = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid inquiry ID" });
        }

        const inquiry = await Inquiry.findById(id).populate("user", "email role");
        if (!inquiry) {
            return res.status(404).json({ success: false, message: "Inquiry not found" });
        }

        inquiry.shared_with_investors = true;
        inquiry.shared_at = new Date();
        inquiry.shared_by = req.user.id;
        inquiry.status = "SHARED_WITH_INVESTORS";
        inquiry.assigned_admin = req.user.id;
        await inquiry.save();

        const investors = await User.find({ role: "INVESTOR", account_status: "APPROVED" }).select("_id");
        await Promise.all([
            notifyUsers(investors.map((investor) => investor._id), {
                title: "New Startup Inquiry Shared by TRACE",
                message: `TRACE shared "${inquiry.subject}" with the Angel network. View and respond in Inquiries.`,
                notification_type: "INQUIRY",
                related_id: inquiry._id,
            }),
            notifyUser({
                user: inquiry.user._id,
                title: "Inquiry Shared with Angel Network",
                message: `TRACE shared your inquiry "${inquiry.subject}" with approved Angels.`,
                notification_type: "INQUIRY",
                related_id: inquiry._id,
            }),
            logAdminActivity({
                admin: req.user.id,
                action: "SHARED_INQUIRY_WITH_INVESTORS",
                details: inquiry.subject,
                related_id: inquiry._id,
            }),
        ]);

        return res.json({ success: true, message: "Inquiry shared with all approved Angels", data: inquiry });
    } catch (error) {
        console.error("Failed to share inquiry with investors:", error);
        return res.status(500).json({ success: false, message: "Failed to share inquiry with investors" });
    }
};

const rejectInquiryWithFeedback = async (req, res) => {
    try {
        const { id } = req.params;
        const feedback = String(req.body.feedback || req.body.message || "").trim();
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid inquiry ID" });
        }
        if (!feedback) {
            return res.status(400).json({ success: false, message: "Training feedback is required when rejecting an inquiry" });
        }

        const inquiry = await Inquiry.findById(id).populate("user", "email role");
        if (!inquiry) {
            return res.status(404).json({ success: false, message: "Inquiry not found" });
        }

        inquiry.status = "REJECTED";
        inquiry.shared_with_investors = false;
        inquiry.rejection_feedback = feedback.slice(0, 2000);
        inquiry.assigned_admin = req.user.id;
        inquiry.responses.push({
            message: `Feedback: ${inquiry.rejection_feedback}`,
            responded_by: req.user.id,
        });
        await inquiry.save();

        await notifyUser({
            user: inquiry.user._id,
            title: "Inquiry Feedback from TRACE",
            message: `Your inquiry "${inquiry.subject}" was not forwarded. TRACE feedback: ${inquiry.rejection_feedback}`,
            notification_type: "INQUIRY",
            related_id: inquiry._id,
        });

        try {
            await sendEmail({
                to: inquiry.user.email,
                subject: `TRACE Angel X - Feedback on Your Inquiry: ${inquiry.subject}`,
                html: `<p>Your inquiry could not be approved/forwarded as submitted. Here is guidance from the TRACE team on how to improve it:</p><p>${escapeHtml(inquiry.rejection_feedback)}</p>`,
            });
        } catch (emailError) {
            console.error("Failed to send inquiry rejection feedback email:", emailError);
        }

        await logAdminActivity({
            admin: req.user.id,
            action: "REJECTED_INQUIRY_WITH_FEEDBACK",
            details: inquiry.subject,
            related_id: inquiry._id,
        });

        return res.json({ success: true, message: "Inquiry rejected with training feedback", data: inquiry });
    } catch (error) {
        console.error("Failed to reject inquiry:", error);
        return res.status(500).json({ success: false, message: "Failed to reject inquiry" });
    }
};

const getSharedInquiries = async (req, res) => {
    try {
        const inquiries = await Inquiry.find({ shared_with_investors: true })
            .populate("user", "email role")
            .sort({ shared_at: -1, createdAt: -1 });
        const userIds = inquiries.map((inquiry) => inquiry.user?._id).filter(Boolean);
        const startups = await Startup.find({ user: { $in: userIds } }).select("user startup_name industry").lean();
        const startupByUser = new Map(startups.map((s) => [String(s.user), s]));

        const data = inquiries.map((inquiry) => {
            const obj = inquiry.toObject();
            const startup = startupByUser.get(String(inquiry.user?._id));
            return {
                ...obj,
                startup_name: startup?.startup_name || undefined,
                startup_industry: startup?.industry || undefined,
            };
        });
        return res.json({ success: true, data });
    } catch (error) {
        console.error("Failed to retrieve shared inquiries:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve shared inquiries" });
    }
};

const respondAsInvestor = async (req, res) => {
    try {
        const { id } = req.params;
        const message = String(req.body.message || "").trim();
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid inquiry ID" });
        }
        if (!message) {
            return res.status(400).json({ success: false, message: "Response message is required" });
        }

        const inquiry = await Inquiry.findById(id).populate("user", "email role");
        if (!inquiry || !inquiry.shared_with_investors) {
            return res.status(404).json({ success: false, message: "Shared inquiry not found" });
        }

        const investorProfile = await Investor.findOne({ user: req.user.id }).select("full_name organization").lean();
        const investorLabel = investorProfile?.full_name
            ? `${investorProfile.full_name}${investorProfile.organization ? ` (${investorProfile.organization})` : ""}`
            : "Approved Angel";

        inquiry.investor_responses.push({
            investor: req.user.id,
            investor_name: investorLabel,
            message: message.slice(0, 2000),
        });
        await inquiry.save();

        const admins = await User.find({ role: "TRACE ADMIN", account_status: "APPROVED" }).select("_id");
        await Promise.all([
            notifyUser({
                user: inquiry.user._id,
                title: "Angel Responded to Your Inquiry",
                message: `${investorLabel} responded to "${inquiry.subject}": ${message.slice(0, 160)}`,
                notification_type: "INQUIRY",
                related_id: inquiry._id,
            }),
            notifyUsers(admins.map((admin) => admin._id), {
                title: "Angel Responded to Shared Inquiry",
                message: `${investorLabel} responded to "${inquiry.subject}".`,
                notification_type: "INQUIRY",
                related_id: inquiry._id,
            }),
        ]);

        return res.json({ success: true, message: "Response sent to startup and TRACE", data: inquiry });
    } catch (error) {
        console.error("Failed to submit investor response:", error);
        return res.status(500).json({ success: false, message: "Failed to submit response" });
    }
};

module.exports = {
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
};
