const mongoose = require("mongoose");
const InvestmentOpportunity = require("../models/InvestmentOpportunity");
const Startup = require("../models/Startup");
const Investor = require("../models/Investor");
const { logAdminActivity } = require("../services/notificationService");

const isParticipant = async (opportunity, user) => {
    if (user.role === "TRACE ADMIN") return true;
    if (user.role === "STARTUP") {
        const startup = await Startup.findOne({ user: user.id }).select("_id");
        return Boolean(startup && String(startup._id) === String(opportunity.startup));
    }
    if (user.role === "INVESTOR") {
        const investor = await Investor.findOne({ user: user.id }).select("_id");
        return Boolean(investor && String(investor._id) === String(opportunity.investor));
    }
    return false;
};

const getMyOpportunities = async (req, res) => {
    try {
        let filter;
        if (req.user.role === "STARTUP") {
            const startup = await Startup.findOne({ user: req.user.id }).select("_id");
            filter = { startup: startup?._id || null };
        } else if (req.user.role === "INVESTOR") {
            const investor = await Investor.findOne({ user: req.user.id }).select("_id");
            filter = { investor: investor?._id || null };
        } else {
            return res.status(403).json({ success: false, message: "Opportunity access is unavailable" });
        }
        const opportunities = await InvestmentOpportunity.find(filter)
            .populate("startup", "startup_name")
            .populate("investor", "full_name")
            .populate("connection", "source status")
            .sort({ updatedAt: -1 });
        const data = opportunities.map((opportunity) => ({
            ...opportunity.toObject(),
            progress_updates: opportunity.progress_updates.filter((update) =>
                String(update.author) === String(req.user.id)
            ),
        }));
        return res.json({ success: true, data });
    } catch (error) {
        console.error("Failed to retrieve opportunities:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve opportunities" });
    }
};

const getAllOpportunities = async (req, res) => {
    try {
        const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
        const filter = status ? { status } : {};
        const opportunities = await InvestmentOpportunity.find(filter)
            .populate("startup", "startup_name")
            .populate("investor", "full_name organization")
            .populate("connection", "source status")
            .sort({ updatedAt: -1 });
        return res.json({ success: true, data: opportunities });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve opportunities" });
    }
};

const addProgressUpdate = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid opportunity ID" });
        }
        const opportunity = await InvestmentOpportunity.findById(req.params.id);
        if (!opportunity || !(await isParticipant(opportunity, req.user))) {
            return res.status(404).json({ success: false, message: "Opportunity not found" });
        }
        const {
            meeting_date,
            meeting_time,
            meeting_method,
            venue,
            meeting_occurred,
            continuity,
            discussion_status,
            summary,
            next_steps,
            follow_up_date,
            investment_confirmed,
            notes,
        } = req.body;
        if (summary && String(summary).length > 5000) {
            return res.status(400).json({ success: false, message: "Summary is too long" });
        }
        const parseBoolean = (value) => {
            if (value === undefined) return undefined;
            if (value === true || value === "true") return true;
            if (value === false || value === "false") return false;
            return null;
        };
        const meetingOccurred = parseBoolean(meeting_occurred);
        const investmentConfirmed = parseBoolean(investment_confirmed);
        if (meetingOccurred === null || investmentConfirmed === null) {
            return res.status(400).json({ success: false, message: "Boolean progress fields must be true or false" });
        }
        const isStartupUpdate = req.user.role === "STARTUP";
        const validMeetingMethods = ["PHYSICAL", "VIRTUAL"];
        const validContinuityValues = ["CONTINUING", "NOT_CONTINUING"];
        if (isStartupUpdate && (
            !meeting_date ||
            !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(meeting_time || "")) ||
            !validMeetingMethods.includes(meeting_method) ||
            (meeting_method === "PHYSICAL" && !String(venue || "").trim()) ||
            !validContinuityValues.includes(continuity) ||
            meetingOccurred === undefined ||
            !String(summary || "").trim()
        )) {
            return res.status(400).json({ success: false, message: "Complete the date, time, meeting details, continuity, meeting status, and comments" });
        }
        if (meeting_method && !validMeetingMethods.includes(meeting_method)) {
            return res.status(400).json({ success: false, message: "Invalid meeting method" });
        }
        if (continuity && !validContinuityValues.includes(continuity)) {
            return res.status(400).json({ success: false, message: "Invalid continuity value" });
        }
        if (meeting_time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(meeting_time))) {
            return res.status(400).json({ success: false, message: "Invalid meeting time" });
        }
        if (venue && String(venue).length > 500) {
            return res.status(400).json({ success: false, message: "Venue is too long" });
        }
        if (investmentConfirmed !== undefined && req.user.role !== "TRACE ADMIN") {
            return res.status(403).json({ success: false, message: "Only TRACE admins can confirm an investment" });
        }
        const update = {
            author: req.user.id,
            meeting_occurred: meetingOccurred,
            meeting_time: meeting_time ? String(meeting_time) : undefined,
            meeting_method: meeting_method || undefined,
            venue: venue ? String(venue).trim() : undefined,
            continuity: continuity || undefined,
            discussion_status: discussion_status ? String(discussion_status).slice(0, 100) : undefined,
            summary: summary ? String(summary).trim() : undefined,
            next_steps: next_steps ? String(next_steps).slice(0, 2000) : undefined,
            notes: notes ? String(notes).slice(0, 2000) : undefined,
            investment_confirmed: investmentConfirmed,
        };
        if (meeting_date) {
            const parsed = new Date(meeting_date);
            if (Number.isNaN(parsed.getTime())) return res.status(400).json({ success: false, message: "Invalid meeting date" });
            update.meeting_date = parsed;
        }
        if (follow_up_date) {
            const parsed = new Date(follow_up_date);
            if (Number.isNaN(parsed.getTime())) return res.status(400).json({ success: false, message: "Invalid follow-up date" });
            update.follow_up_date = parsed;
        }
        Object.keys(update).forEach((key) => update[key] === undefined && delete update[key]);
        opportunity.progress_updates.push(update);
        if (req.user.role === "TRACE ADMIN" && req.body.status) {
            const allowed = [
                "INTEREST_EXPRESSED", "INTRODUCTION_REQUESTED", "INTRODUCTION_COMPLETED",
                "INITIAL_DISCUSSION", "DUE_DILIGENCE", "NEGOTIATION",
                "INVESTMENT_CONFIRMED", "INVESTMENT_COMPLETED", "NOT_PROCEEDING",
            ];
            if (!allowed.includes(req.body.status)) {
                return res.status(400).json({ success: false, message: "Invalid opportunity status" });
            }
            opportunity.status = req.body.status;
        } else if (req.body.status) {
            return res.status(403).json({ success: false, message: "Only TRACE admins can change the pipeline status" });
        }
        if (investmentConfirmed === true && req.user.role === "TRACE ADMIN") {
            opportunity.status = "INVESTMENT_CONFIRMED";
        }
        opportunity.updated_by = req.user.id;
        await opportunity.save();
        if (req.user.role === "TRACE ADMIN") {
            await logAdminActivity({
                admin: req.user.id,
                action: "UPDATED_INVESTMENT_OPPORTUNITY",
                details: `Opportunity ${opportunity._id}: ${opportunity.status}`,
                related_id: opportunity._id,
            });
        }
        const responseData = opportunity.toObject();
        if (req.user.role !== "TRACE ADMIN") {
            responseData.progress_updates = responseData.progress_updates.filter((progress) =>
                String(progress.author) === String(req.user.id)
            );
        }
        return res.json({ success: true, message: "Progress update saved", data: responseData });
    } catch (error) {
        console.error("Failed to save opportunity update:", error);
        return res.status(500).json({ success: false, message: "Failed to save progress update" });
    }
};

module.exports = { getMyOpportunities, getAllOpportunities, addProgressUpdate };
