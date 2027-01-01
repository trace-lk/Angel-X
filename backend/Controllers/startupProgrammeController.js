const mongoose = require("mongoose");
const Startup = require("../models/Startup");
const StartupEvaluation = require("../models/StartupEvaluation");
const PitchSubmission = require("../models/PitchSubmission");
const User = require("../models/User");
const { notifyUser, logAdminActivity } = require("../services/notificationService");

const getEvaluations = async (req, res) => {
    try {
        const approvedUsers = await User.find({ role: "STARTUP", account_status: "APPROVED" }).distinct("_id");
        const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
        const startupFilter = {
            user: { $in: approvedUsers },
            ...(status ? { evaluation_status: status } : {}),
        };
        const startups = await Startup.find(startupFilter)
            .select("startup_name industry location evaluation_status selection_stages createdAt")
            .sort({ createdAt: -1 });
        const evaluations = await StartupEvaluation.find({ startup: { $in: startups.map((startup) => startup._id) } })
            .populate("updated_by", "email")
            .sort({ updatedAt: -1 });
        const byStartup = new Map(evaluations.map((evaluation) => [String(evaluation.startup), evaluation]));
        const data = startups.map((startup) => {
            const evaluation = byStartup.get(String(startup._id));
            return evaluation
                ? { ...evaluation.toObject(), startup }
                : { startup, status: startup.evaluation_status || "APPLICATION_RECEIVED", scores: [], internal_comments: [] };
        });
        return res.json({ success: true, data });
    } catch (error) {
        console.error("Failed to retrieve evaluations:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve evaluations" });
    }
};

const getEvaluation = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.startupId)) {
            return res.status(400).json({ success: false, message: "Invalid startup ID" });
        }
        const evaluation = await StartupEvaluation.findOne({ startup: req.params.startupId })
            .populate("startup")
            .populate("internal_comments.admin", "email");
        return res.json({ success: true, data: evaluation });
    } catch (error) {
        console.error("Failed to retrieve evaluation:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve evaluation" });
    }
};

const saveEvaluation = async (req, res) => {
    try {
        const { startupId } = req.params;
        const { status, scores, comment, decision_reason, selection_stages: selectionStages } = req.body;
        const allowedStatuses = [
            "APPLICATION_RECEIVED",
            "UNDER_REVIEW",
            "ADDITIONAL_INFORMATION_REQUIRED",
            "EVALUATION_COMPLETED",
            "SHORTLISTED",
            "ADDITIONAL_PITCH_INVITED",
            "PITCHING_SELECTED",
            "NOT_SELECTED",
        ];
        if (!mongoose.Types.ObjectId.isValid(startupId)) {
            return res.status(400).json({ success: false, message: "Invalid startup ID" });
        }
        const startup = await Startup.findById(startupId).populate("user", "email");
        if (!startup) return res.status(404).json({ success: false, message: "Startup not found" });
        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid evaluation status" });
        }
        if (scores !== undefined) {
            if (!Array.isArray(scores) || scores.some((item) =>
                !item.criterion || !Number.isFinite(Number(item.score)) ||
                !Number.isFinite(Number(item.maximum)) || Number(item.score) < 0 ||
                Number(item.maximum) < 1 || Number(item.score) > Number(item.maximum)
            )) {
                return res.status(400).json({ success: false, message: "Evaluation scores are invalid" });
            }
        }
        const validSelectionStages = ["ROUND_1", "ROUND_2", "MINI_PITCH", "ANGEL_X_FINALIST"];
        if (selectionStages !== undefined && (
            !Array.isArray(selectionStages) ||
            selectionStages.some((stage) => !validSelectionStages.includes(stage))
        )) {
            return res.status(400).json({ success: false, message: "Startup selection stages are invalid" });
        }
        const nextSelectionStages = selectionStages === undefined
            ? [...(startup.selection_stages || [])]
            : [...new Set(selectionStages)];
        if (status === "PITCHING_SELECTED" && !nextSelectionStages.includes("ANGEL_X_FINALIST")) {
            nextSelectionStages.push("ANGEL_X_FINALIST");
        }
        const nextStatus = nextSelectionStages.includes("ANGEL_X_FINALIST") ? "PITCHING_SELECTED" : status;

        const evaluation = await StartupEvaluation.findOneAndUpdate(
            { startup: startupId },
            {
                $set: {
                    ...(nextStatus ? { status: nextStatus } : {}),
                    ...(scores !== undefined ? { scores } : {}),
                    ...(decision_reason !== undefined ? { decision_reason: String(decision_reason).slice(0, 2000) } : {}),
                    updated_by: req.user.id,
                    ...(status === "EVALUATION_COMPLETED" ? { completed_by: req.user.id, completed_at: new Date() } : {}),
                },
                ...(comment ? {
                    $push: {
                        internal_comments: {
                            admin: req.user.id,
                            message: String(comment).trim().slice(0, 4000),
                        },
                    },
                } : {}),
            },
            { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        );
        if (nextStatus) startup.evaluation_status = nextStatus;
        if (selectionStages !== undefined || nextStatus === "PITCHING_SELECTED") {
            startup.selection_stages = nextSelectionStages;
        }
        await startup.save();
        await logAdminActivity({
            admin: req.user.id,
            action: "UPDATED_STARTUP_EVALUATION",
            details: `Startup ${startup._id}: ${nextStatus || "progress saved"}`,
            related_id: startup._id,
        });
        if (nextStatus && startup.user?._id) {
            await notifyUser({
                user: startup.user._id,
                title: "Startup Evaluation Updated",
                message: `TRACE updated your application evaluation to ${nextStatus.replace(/_/g, " ").toLowerCase()}.`,
                notification_type: "APPLICATION",
                related_id: startup._id,
            });
        }
        return res.json({ success: true, message: "Evaluation saved", data: evaluation });
    } catch (error) {
        console.error("Failed to save evaluation:", error);
        return res.status(400).json({ success: false, message: "Failed to save evaluation", error: error.message });
    }
};

const requestAdditionalInformation = async (req, res) => {
    try {
        const { startupId } = req.params;
        const message = String(req.body.message || "").trim();
        if (!mongoose.Types.ObjectId.isValid(startupId) || !message) {
            return res.status(400).json({ success: false, message: "A valid startup and request message are required" });
        }
        const startup = await Startup.findById(startupId).populate("user", "email");
        if (!startup) return res.status(404).json({ success: false, message: "Startup not found" });
        const evaluation = await StartupEvaluation.findOneAndUpdate(
            { startup: startupId },
            {
                $set: {
                    status: "ADDITIONAL_INFORMATION_REQUIRED",
                    applicant_message: message.slice(0, 4000),
                    applicant_reply: "",
                    updated_by: req.user.id,
                },
                $push: {
                    internal_comments: { admin: req.user.id, message: `Information requested: ${message}` },
                },
            },
            { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
        );
        startup.evaluation_status = "ADDITIONAL_INFORMATION_REQUIRED";
        await startup.save();
        await notifyUser({
            user: startup.user._id,
            title: "Additional Information Requested",
            message: `TRACE requested additional information: ${message.slice(0, 300)}`,
            notification_type: "APPLICATION",
            related_id: startup._id,
        });
        await logAdminActivity({
            admin: req.user.id,
            action: "REQUESTED_STARTUP_INFORMATION",
            details: `Startup ${startup._id}`,
            related_id: startup._id,
        });
        return res.json({ success: true, message: "Information request sent", data: evaluation });
    } catch (error) {
        console.error("Failed to request startup information:", error);
        return res.status(500).json({ success: false, message: "Failed to request information" });
    }
};

const getMyEvaluation = async (req, res) => {
    try {
        const startup = await Startup.findOne({ user: req.user.id }).select("_id evaluation_status");
        if (!startup) return res.status(404).json({ success: false, message: "Startup profile not found" });
        const evaluation = await StartupEvaluation.findOne({ startup: startup._id })
            .select("status applicant_message applicant_reply decision_reason updatedAt");
        return res.json({
            success: true,
            data: evaluation || {
                status: startup.evaluation_status,
                applicant_message: "",
                applicant_reply: "",
            },
        });
    } catch (error) {
        console.error("Failed to retrieve startup evaluation status:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve evaluation status" });
    }
};

const replyToEvaluation = async (req, res) => {
    try {
        const message = String(req.body.message || "").trim();
        if (!message || message.length > 4000) {
            return res.status(400).json({ success: false, message: "A reply between 1 and 4000 characters is required" });
        }
        const startup = await Startup.findOne({ user: req.user.id }).select("_id");
        if (!startup) return res.status(404).json({ success: false, message: "Startup profile not found" });
        const evaluation = await StartupEvaluation.findOne({
            startup: startup._id,
            status: "ADDITIONAL_INFORMATION_REQUIRED",
        });
        if (!evaluation) return res.status(409).json({ success: false, message: "No additional information is currently requested" });
        evaluation.applicant_reply = message;
        evaluation.status = "UNDER_REVIEW";
        evaluation.updated_by = req.user.id;
        await evaluation.save();
        await Startup.updateOne({ _id: startup._id }, { evaluation_status: "UNDER_REVIEW" });
        const admins = await User.find({ role: "TRACE ADMIN", account_status: "APPROVED" }).select("_id");
        await Promise.all(admins.map((admin) => notifyUser({
            user: admin._id,
            title: "Startup Replied to Information Request",
            message: "A startup has submitted the additional information TRACE requested.",
            notification_type: "APPLICATION",
            related_id: startup._id,
        })));
        return res.json({ success: true, message: "Reply sent to TRACE", data: evaluation });
    } catch (error) {
        console.error("Failed to submit evaluation reply:", error);
        return res.status(500).json({ success: false, message: "Failed to submit evaluation reply" });
    }
};

const getMyInvestmentSuccess = async (req, res) => {
    try {
        const startup = await Startup.findOne({ user: req.user.id }).select("investment_success");
        if (!startup) return res.status(404).json({ success: false, message: "Startup profile not found" });
        return res.json({ success: true, data: startup.investment_success || null });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to load investment success story" });
    }
};

const updateMyInvestmentSuccess = async (req, res) => {
    const { secured, summary = "" } = req.body || {};
    if (typeof secured !== "boolean" || typeof summary !== "string" || summary.length > 1000) {
        return res.status(400).json({ success: false, message: "Choose a funding status and keep your story within 1,000 characters" });
    }
    try {
        const startup = await Startup.findOne({ user: req.user.id }).select("+investment_success");
        if (!startup) return res.status(404).json({ success: false, message: "Startup profile not found" });
        startup.investment_success = secured ? {
            summary: summary.trim(),
            reported_at: startup.investment_success?.reported_at || new Date(),
        } : undefined;
        await startup.save({ validateModifiedOnly: true });
        return res.json({ success: true, data: startup.investment_success || null });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to save investment success story" });
    }
};

const getMyPitches = async (req, res) => {
    try {
        const startup = await Startup.findOne({ user: req.user.id }).select("_id");
        if (!startup) return res.json({ success: true, data: [] });
        const submissions = await PitchSubmission.find({ startup: startup._id }).sort({ createdAt: -1 });
        return res.json({ success: true, data: submissions });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve pitch submissions" });
    }
};

const submitPitch = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ success: false, message: "A pitch file is required" });
        const mediaType = req.body.media_type;
        if (!["PITCH_DECK", "PITCH_VIDEO"].includes(mediaType)) {
            return res.status(400).json({ success: false, message: "Select whether this file is a pitch deck or pitch video" });
        }
        const videoMimeTypes = ["video/mp4", "video/webm", "video/quicktime"];
        const deckMimeTypes = [
            "application/pdf",
            "application/vnd.ms-powerpoint",
            "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        ];
        if (!(mediaType === "PITCH_VIDEO" ? videoMimeTypes : deckMimeTypes).includes(req.file.mimetype)) {
            return res.status(400).json({
                success: false,
                message: mediaType === "PITCH_VIDEO"
                    ? "Upload an MP4, WebM, or QuickTime video"
                    : "Upload a PDF or PowerPoint pitch deck",
            });
        }
        const startup = await Startup.findOne({ user: req.user.id });
        if (!startup) return res.status(404).json({ success: false, message: "Startup profile not found" });
        const pitch = await PitchSubmission.create({
            startup: startup._id,
            submitted_by: req.user.id,
            pitch_type: req.body.pitch_type || "INITIAL",
            media_type: mediaType,
            file_url: `/uploads/${req.file.filename}`,
            file_name: req.file.originalname,
            notes: String(req.body.notes || "").slice(0, 2000),
        });
        startup.pitch_status = "SUBMITTED";
        await startup.save();
        const admins = await User.find({ role: "TRACE ADMIN", account_status: "APPROVED" }).select("_id");
        await Promise.all(admins.map((admin) => notifyUser({
            user: admin._id,
            title: "New Pitch Submission",
            message: "A startup submitted pitch material for review.",
            notification_type: "DOCUMENT",
            related_id: pitch._id,
        })));
        return res.status(201).json({ success: true, message: "Pitch submitted for TRACE review", data: pitch });
    } catch (error) {
        console.error("Failed to submit pitch:", error);
        return res.status(500).json({ success: false, message: "Failed to submit pitch" });
    }
};

const getAllPitches = async (req, res) => {
    try {
        const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
        const filter = status ? { status } : {};
        const pitches = await PitchSubmission.find(filter)
            .populate("startup", "startup_name industry evaluation_status")
            .populate("submitted_by", "email")
            .sort({ createdAt: -1 });
        return res.json({ success: true, data: pitches });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve pitch submissions" });
    }
};

const reviewPitch = async (req, res) => {
    try {
        const { status, review_notes } = req.body;
        if (!["APPROVED", "REVISION_REQUIRED", "REJECTED"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid pitch decision" });
        }
        const pitch = await PitchSubmission.findById(req.params.id).populate("startup");
        if (!pitch) return res.status(404).json({ success: false, message: "Pitch submission not found" });
        pitch.status = status;
        pitch.reviewed_by = req.user.id;
        pitch.reviewed_at = new Date();
        pitch.review_notes = String(review_notes || "").slice(0, 2000);
        await pitch.save();
        pitch.startup.pitch_status = status === "APPROVED" ? "APPROVED" :
            status === "REVISION_REQUIRED" ? "REVISION_REQUIRED" : "NOT_SUBMITTED";
        await pitch.startup.save();
        await notifyUser({
            user: pitch.submitted_by,
            title: "Pitch Submission Reviewed",
            message: `TRACE reviewed your pitch submission: ${status.replace(/_/g, " ").toLowerCase()}.`,
            notification_type: "DOCUMENT",
            related_id: pitch._id,
        });
        await logAdminActivity({
            admin: req.user.id,
            action: "REVIEWED_PITCH_SUBMISSION",
            details: `Pitch ${pitch._id}: ${status}`,
            related_id: pitch._id,
        });
        return res.json({ success: true, message: "Pitch review saved", data: pitch });
    } catch (error) {
        console.error("Failed to review pitch:", error);
        return res.status(500).json({ success: false, message: "Failed to review pitch" });
    }
};

module.exports = {
    getMyInvestmentSuccess,
    updateMyInvestmentSuccess,
    getEvaluations,
    getEvaluation,
    saveEvaluation,
    requestAdditionalInformation,
    getMyEvaluation,
    replyToEvaluation,
    getMyPitches,
    submitPitch,
    getAllPitches,
    reviewPitch,
};
