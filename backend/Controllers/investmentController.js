const mongoose = require("mongoose");
const Investment = require("../models/Investment");
const Startup = require("../models/Startup");
const Investor = require("../models/Investor");
const User = require("../models/User");
const { notifyUser, logAdminActivity } = require("../services/notificationService");

const normalizeInvestment = async (input) => {
    const data = { ...input };
    if (!data.investment_date || Number.isNaN(new Date(data.investment_date).getTime())) {
        return { error: "A valid investment date is required" };
    }
    data.investment_date = new Date(data.investment_date);
    if (data.transaction_reference !== undefined) {
        data.transaction_reference = String(data.transaction_reference).trim();
        if (!data.transaction_reference) delete data.transaction_reference;
    }
    for (const field of ["amount", "amount_committed", "amount_invested"]) {
        if (data[field] !== undefined && data[field] !== "" &&
            (!Number.isFinite(Number(data[field])) || Number(data[field]) < 0)) {
            return { error: `${field.replace(/_/g, " ")} must be a non-negative amount` };
        }
    }
    const investmentType = data.investment_type || "ANGEL";
    if (!["ANGEL", "CORPORATE", "TRACE", "JOINT"].includes(investmentType)) {
        return { error: "Invalid investor type" };
    }
    data.investment_type = investmentType;
    data.source = data.source || "ANGEL_X";
    data.currency = data.currency || "LKR";
    data.amount_committed = data.amount_committed === undefined || data.amount_committed === "" ? 0 : Number(data.amount_committed);
    data.amount_invested = data.amount_invested === undefined || data.amount_invested === "" ? 0 : Number(data.amount_invested);
    if (data.equity_percentage === "") delete data.equity_percentage;
    const startup = data.startup && mongoose.Types.ObjectId.isValid(data.startup)
        ? await Startup.findById(data.startup)
        : null;
    if (!startup) return { error: "A valid startup is required" };
    let investor = null;
    if (investmentType === "TRACE") {
        data.investor = undefined;
        if (!(Number(data.amount_committed) > 0 || Number(data.amount_invested) > 0)) {
            return { error: "TRACE must have an actual investment commitment or transaction" };
        }
    } else {
        investor = data.investor && mongoose.Types.ObjectId.isValid(data.investor)
            ? await Investor.findById(data.investor)
            : null;
        if (!investor) return { error: "A valid investor is required for this investor type" };
    }
    if (data.equity_percentage !== undefined && data.equity_percentage !== "" &&
        (!Number.isFinite(Number(data.equity_percentage)) || Number(data.equity_percentage) < 0 || Number(data.equity_percentage) > 100)) {
        return { error: "Equity percentage must be between 0 and 100" };
    }
    if (data.amount === undefined || data.amount === "") {
        data.amount = Number(data.amount_invested || data.amount_committed || 0);
    }
    return { data, startup, investor };
};

const isDuplicateTransaction = async (data, excludingId) => {
    if (data.transaction_reference) {
        const byReference = await Investment.findOne({
            transaction_reference: data.transaction_reference,
            ...(excludingId ? { _id: { $ne: excludingId } } : {}),
        }).select("_id");
        if (byReference) return true;
    }
    if (!data.investment_date) return false;
    const filter = {
        startup: data.startup,
        investor: data.investor || null,
        investment_type: data.investment_type || "ANGEL",
        source: data.source || "ANGEL_X",
        investment_date: data.investment_date,
        amount_committed: data.amount_committed || 0,
        amount_invested: data.amount_invested || 0,
        currency: data.currency || "LKR",
        ...(excludingId ? { _id: { $ne: excludingId } } : {}),
    };
    return Boolean(await Investment.findOne(filter).select("_id"));
};

const createInvestment = async (req, res) => {
    try {
        const normalized = await normalizeInvestment(req.body);
        if (normalized.error) return res.status(400).json({ success: false, message: normalized.error });
        const { data } = normalized;
        const participantIds = [normalized.startup.user, normalized.investor?.user].filter(Boolean);
        const approvedParticipants = await User.find({
            _id: { $in: participantIds },
            account_status: "APPROVED",
        }).distinct("_id");
        if (approvedParticipants.length !== participantIds.length) {
            return res.status(400).json({ success: false, message: "Investment records can only be created for approved platform participants" });
        }
        if (await isDuplicateTransaction(data)) {
            return res.status(409).json({ success: false, message: "This transaction appears to have already been recorded" });
        }

        const investment = await Investment.create({
            ...data,
            created_by: req.user.id,
        });

        const { startup: startupDoc, investor: investorDoc } = normalized;

        if (startupDoc) {
            await notifyUser({
                user: startupDoc.user,
                title: "Investment Update",
                message: "A new investment record has been added to your profile by TRACE.",
                notification_type: "INVESTMENT",
                related_id: investment._id,
            });
        }

        if (investorDoc) {
            await notifyUser({
                user: investorDoc.user,
                title: "Investment Update",
                message: "A new investment record has been added to your portfolio by TRACE.",
                notification_type: "INVESTMENT",
                related_id: investment._id,
            });
        }

        await logAdminActivity({
            admin: req.user.id,
            action: "CREATED_INVESTMENT",
            related_id: investment._id,
        });

        return res.status(201).json({ success: true, message: "Investment recorded", data: investment });
    } catch (error) {
        console.error("Failed to create investment:", error);
        if (error.code === 11000) return res.status(409).json({ success: false, message: "This transaction reference is already recorded" });
        const status = ["ValidationError", "CastError"].includes(error.name) ? 400 : 500;
        return res.status(status).json({ success: false, message: status === 400 ? error.message : "Failed to create investment" });
    }
};

const updateInvestment = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid investment ID" });
        }

        const current = await Investment.findById(id);
        if (!current) return res.status(404).json({ success: false, message: "Investment not found" });
        const editableFields = [
            "startup", "investor", "cohort", "investment_stage", "amount", "amount_committed",
            "amount_invested", "round_stage", "investment_status", "transaction_reference",
            "currency", "equity_percentage", "investment_type", "source", "investment_date", "notes",
        ];
        const updates = Object.fromEntries(Object.entries(req.body).filter(([field]) => editableFields.includes(field)));
        const currentData = Object.fromEntries(editableFields.map((field) => [field, current[field]]));
        const normalized = await normalizeInvestment({ ...currentData, ...updates });
        if (normalized.error) return res.status(400).json({ success: false, message: normalized.error });
        if (await isDuplicateTransaction(normalized.data, id)) {
            return res.status(409).json({ success: false, message: "This transaction appears to have already been recorded" });
        }
        const update = { $set: normalized.data };
        if (Object.prototype.hasOwnProperty.call(updates, "transaction_reference") && !String(updates.transaction_reference || "").trim()) {
            update.$unset = { transaction_reference: 1 };
        }
        const investment = await Investment.findByIdAndUpdate(id, update, {
            new: true,
            runValidators: true,
        });

        await logAdminActivity({
            admin: req.user.id,
            action: "UPDATED_INVESTMENT",
            related_id: investment._id,
        });

        return res.json({ success: true, message: "Investment updated", data: investment });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ success: false, message: "This transaction reference is already recorded" });
        return res.status(400).json({ success: false, message: "Failed to update investment", error: error.message });
    }
};

const getAllInvestments = async (req, res) => {
    try {
        const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
        const cohort = typeof req.query.cohort === "string" ? req.query.cohort.trim() : "";
        const filter = {};

        if (status) filter.investment_stage = status;
        if (cohort) {
            if (!mongoose.Types.ObjectId.isValid(cohort)) {
                return res.status(400).json({ success: false, message: "Invalid cohort ID" });
            }
            filter.cohort = cohort;
        }

        const investments = await Investment.find(filter)
            .populate("startup", "startup_name industry")
            .populate("investor", "full_name organization")
            .populate("cohort", "cohort_name year")
            .sort({ createdAt: -1 });

        return res.json({ success: true, data: investments });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve investments" });
    }
};

const getMyInvestments = async (req, res) => {
    try {
        let filter = {};

        if (req.user.role === "STARTUP") {
            const startup = await Startup.findOne({ user: req.user.id });
            if (!startup) return res.json({ success: true, data: [] });
            filter = { startup: startup._id };
        } else if (req.user.role === "INVESTOR") {
            const investor = await Investor.findOne({ user: req.user.id });
            if (!investor) return res.json({ success: true, data: [] });
            filter = { investor: investor._id };
        } else {
            return res.status(400).json({ success: false, message: "Not applicable for this role" });
        }

        const investments = await Investment.find(filter)
            .populate("startup", "startup_name industry")
            .populate("investor", "full_name organization")
            .populate("cohort", "cohort_name year")
            .sort({ createdAt: -1 });

        return res.json({ success: true, data: investments });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve investments" });
    }
};

module.exports = {
    createInvestment,
    updateInvestment,
    getAllInvestments,
    getMyInvestments,
};
