const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Cohort = require("../models/Cohort");
const Startup = require("../models/Startup");
const Investor = require("../models/Investor");
const CohortInvestor = require("../models/CohortInvestor");
const Notification = require("../models/Notification");
const Event = require("../models/Event");
const Inquiry = require("../models/Inquiry");
const ConnectionRequest = require("../models/ConnectionRequest");
const Investment = require("../models/Investment");
const InvestmentOpportunity = require("../models/InvestmentOpportunity");
const CohortApplication = require("../models/CohortApplication");
const CohortSelectionSummary = require("../models/CohortSelectionSummary");
const AdminActivity = require("../models/AdminActivity");
const { sendEmail } = require("../services/emailService");

const getCohorts = async (req, res) => {
    try {
        const cohorts = await Cohort.find()
            .populate("startups")
            .populate("investors");

        return res.json({ success: true, data: cohorts });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve cohorts",
        });
    }
};

const getCohort = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid cohort ID" });
        }

        const cohort = await Cohort.findById(req.params.id)
            .populate("startups")
            .populate("investors");

        if (!cohort) {
            return res.status(404).json({ success: false, message: "Cohort not found" });
        }

        return res.json({ success: true, data: cohort });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve cohort" });
    }
};

const updateCohort = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid cohort ID" });
        }

        const allowedCohortFields = ["cohort_name", "year", "description", "start_date", "end_date", "status"];
        const cohortUpdates = Object.fromEntries(
            Object.entries(req.body || {}).filter(([field]) => allowedCohortFields.includes(field))
        );

        const cohort = await Cohort.findByIdAndUpdate(
            req.params.id,
            { $set: cohortUpdates },
            { new: true, runValidators: true }
        );

        if (!cohort) {
            return res.status(404).json({ success: false, message: "Cohort not found" });
        }

        return res.json({ success: true, message: "Cohort updated successfully", data: cohort });
    } catch (error) {
        return res.status(400).json({
            success: false,
            message: "Cohort update failed",
            error: error.message,
        });
    }
};

const addStartupToCohort = async (req, res) => {
    return addProfileToCohort(req, res, Startup, "startups", "startup");
};

const addInvestorToCohort = async (req, res) => {
    return addProfileToCohort(req, res, Investor, "investors", "investor");
};

const addProfileToCohort = async (req, res, Model, field, label) => {
    try {
        const { id, [`${label}Id`]: profileId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(profileId)) {
            return res.status(400).json({ success: false, message: "Invalid cohort or profile ID" });
        }

        const [cohort, profile] = await Promise.all([
            Cohort.findById(id),
            Model.findById(profileId),
        ]);

        if (!cohort) {
            return res.status(404).json({ success: false, message: "Cohort not found" });
        }

        if (!profile) {
            return res.status(404).json({ success: false, message: `${label} profile not found` });
        }

        const alreadyAdded = cohort[field].some((entry) => entry.equals(profile._id));
        if (!alreadyAdded) {
            cohort[field].push(profile._id);
        }
        if (Model === Startup) {
            await Cohort.updateMany(
                { _id: { $ne: cohort._id }, startups: profile._id },
                { $pull: { startups: profile._id } }
            );
            profile.cohort = cohort._id;
            await Promise.all([cohort.save(), profile.save()]);
        } else if (!alreadyAdded) {
            await cohort.save();
        }

        return res.json({
            success: true,
            message: `${label} added to cohort successfully`,
            data: cohort,
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: `Failed to add ${label} to cohort` });
    }
};

const createCohort = async (req, res) => {
    try {
        const cohort = await Cohort.create({
            cohort_name: req.body.cohort_name,
            year: req.body.year,
            description: req.body.description,
            start_date: req.body.start_date,
            end_date: req.body.end_date,
            status: req.body.status,
        });

        return res.status(201).json({
            success: true,
            message: "Cohort created successfully",
            data: cohort,
        });
    } catch (error) {
        console.error("Cohort creation error:", error);

        return res.status(400).json({
            success: false,
            message: "Cohort creation failed",
            error: error.message,
        });
    }
};

const getPendingApplications = async (req, res) => {
    try {
        const users = await User.find({
            account_status: "PENDING",
            role: {
                $in: ["STARTUP","INVESTOR"],
            },
        }).select ("-password_hash");

        res.json({
            success: true,
            data: users,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve applications",
        });
    }
};

const getCohortApplications = async (req, res) => {
    try {
        const filter = {};
        if (req.query.year !== undefined) {
            const cohortYear = Number(req.query.year);
            if (!Number.isInteger(cohortYear) || cohortYear < 2000 || cohortYear > 2100) {
                return res.status(400).json({ success: false, message: "Invalid cohort year" });
            }
            filter.cohort_year = cohortYear;
        }
        const applications = await CohortApplication.find(filter)
            .sort({ source_record_number: 1 })
            .lean();
        return res.json({ success: true, data: applications });
    } catch (error) {
        console.error("Failed to retrieve cohort applications:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve cohort applications" });
    }
};

const getCohortInvestors = async (req, res) => {
    try {
        const filter = {};
        if (req.query.year !== undefined) {
            const cohortYear = Number(req.query.year);
            if (!Number.isInteger(cohortYear) || cohortYear < 2000 || cohortYear > 2100) {
                return res.status(400).json({ success: false, message: "Invalid cohort year" });
            }
            filter.cohort_year = cohortYear;
        }
        const investors = await CohortInvestor.find(filter)
            .sort({ nda_signed: -1, full_name: 1 })
            .lean();
        return res.json({ success: true, data: investors });
    } catch (error) {
        console.error("Failed to retrieve cohort investors:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve cohort investors" });
    }
};

const updateCohortInvestor = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid cohort investor ID" });
        }
        if (typeof req.body.nda_signed !== "boolean") {
            return res.status(400).json({ success: false, message: "NDA status must be true or false" });
        }
        const investor = await CohortInvestor.findByIdAndUpdate(
            req.params.id,
            { $set: { nda_signed: req.body.nda_signed } },
            { new: true, runValidators: true }
        );
        if (!investor) return res.status(404).json({ success: false, message: "Cohort investor not found" });
        await AdminActivity.create({
            admin: req.user.id,
            action: "UPDATED_COHORT_INVESTOR_NDA",
            details: `${investor.full_name}: NDA ${investor.nda_signed ? "signed" : "not signed"} (${investor.cohort_year})`,
            related_id: investor._id,
        });
        return res.json({ success: true, message: "Cohort investor updated", data: investor });
    } catch (error) {
        console.error("Failed to update cohort investor:", error);
        return res.status(500).json({ success: false, message: "Failed to update cohort investor" });
    }
};

const requestApplicationInformation = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid application ID" });
        }
        const message = String(req.body.message || "").trim();
        if (!message || message.length > 2000) {
            return res.status(400).json({ success: false, message: "A request message between 1 and 2000 characters is required" });
        }
        const user = await User.findById(req.params.id);
        if (!user || user.account_status !== "PENDING" || !["STARTUP", "INVESTOR"].includes(user.role)) {
            return res.status(404).json({ success: false, message: "Pending application not found" });
        }
        user.application_message = message;
        user.application_reply = undefined;
        user.application_replied_at = undefined;
        await user.save();
        await Notification.create({
            user: user._id,
            title: "Additional Information Requested",
            message,
            notification_type: "APPLICATION",
            related_id: user._id,
        });
        try {
            await sendEmail({
                to: user.email,
                subject: "Additional information requested - TRACE Angel X",
                html: `<p>TRACE has requested additional information about your application.</p><p>${message.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p><p>Please sign in to your application status page to reply.</p>`,
            });
        } catch (emailError) {
            console.error("Failed to send application information request email:", emailError);
        }
        await AdminActivity.create({
            admin: req.user.id,
            action: "REQUESTED_APPLICATION_INFORMATION",
            details: user.email,
            related_id: user._id,
        });
        return res.json({ success: true, message: "Additional information requested" });
    } catch (error) {
        console.error("Failed to request application information:", error);
        return res.status(500).json({ success: false, message: "Failed to request additional information" });
    }
};

const approveUser = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid user ID" });
        }
        const user =await User.findById(req.params.id);

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "User not found",
            });
        }

        user.account_status = "APPROVED";

        await user.save();

        await Notification.create({
            user: user._id,
            title: "TRACE Angel X Account Approved",
            message: "Your TRACE Angel X account has been approved. You can now access the platform.",
            notification_type: "APPROVAL",
        });

        try {
            await sendEmail({
                to: user.email,
                subject: "TRACE Angel X Account Approved",
                html: `
                    <h2>Your TRACE Angel X account has been approved</h2>
                    <p>Your account is now active.</p>
                    <p>You can log in to the TRACE Angel X platform.</p>
                `,
            });
        } catch (emailError) {
            console.error("Failed to send approval email:", emailError);
        }

        await AdminActivity.create({
            admin: req.user.id,
            action: "APPROVED_APPLICATION",
            details: user.email,
            related_id: user._id,
        });

        res.json({
            success: true,
            message: "User approved successfully",
            data: {
                id: user._id,
                email: user.email,
                role: user.role,
                status: user.account_status,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Approval failed",
        });
    }
};

const rejectUser = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid user ID" });
        }
        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        user.account_status = "REJECTED";

        await user.save();

        await Notification.create({
            user: user._id,
            title: "TRACE Angel X Account Status",
            message: "Your application for TRACE Angel X has been reviewed and rejected.",
            notification_type: "REJECTION",
        });

        await AdminActivity.create({
            admin: req.user.id,
            action: "REJECTED_APPLICATION",
            details: user.email,
            related_id: user._id,
        });

        res.json({
            success: true,
            message: "User rejected",
        });
    } catch (error) {
        res.status(500).json ({
            success: false,
            message: "Rejection failed",
        });
    }
};

const setUserStatus = async (req, res) => {
    try {
        const { status } = req.body;

        if (!["APPROVED", "SUSPENDED", "REJECTED"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid status" });
        }

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid user ID" });
        }

        const user = await User.findById(req.params.id);

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        if (user.role === "TRACE ADMIN" && status !== "APPROVED") {
            return res.status(400).json({ success: false, message: "Admin accounts cannot be suspended or rejected here" });
        }

        user.account_status = status;
        if (status !== "APPROVED") {
            user.token_version = (user.token_version || 0) + 1;
        }
        await user.save();

        await Notification.create({
            user: user._id,
            title: "Account Status Updated",
            message: `Your TRACE Angel X account status has been updated to ${status}.`,
            notification_type: status === "SUSPENDED" ? "SYSTEM" : "APPROVAL",
        });

        await AdminActivity.create({
            admin: req.user.id,
            action: "UPDATED_ACCOUNT_STATUS",
            details: `${user.email} -> ${status}`,
            related_id: user._id,
        });

        return res.json({ success: true, message: "Account status updated", data: { id: user._id, status: user.account_status } });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to update account status" });
    }
};

const getAdmins = async (req, res) => {
    try {
        const admins = await User.find({ role: "TRACE ADMIN" })
            .select("-password_hash -reset_token -reset_token_expires")
            .sort({ createdAt: -1 });

        return res.json({ success: true, data: admins });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve admins" });
    }
};

const createAdminAccount = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "A valid email and a password of at least 8 characters are required",
            });
        }

        const existing = await User.findOne({ email: email.toLowerCase() });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists",
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const admin = await User.create({
            email: email.toLowerCase(),
            password_hash: passwordHash,
            role: "TRACE ADMIN",
            account_status: "APPROVED",
        });

        await AdminActivity.create({
            admin: req.user.id,
            action: "CREATED_ADMIN",
            details: admin.email,
            related_id: admin._id,
        });

        try {
            await sendEmail({
                to: admin.email,
                subject: "TRACE Angel X - Admin Access Granted",
                html: `
                    <h2>You've been added as a TRACE Angel X administrator</h2>
                    <p>You can now sign in at the TRACE Angel X platform using this email address.</p>
                `,
            });
        } catch (emailError) {
            console.error("Failed to send admin invite email:", emailError);
        }

        return res.status(201).json({
            success: true,
            message: "Admin account created successfully",
            data: {
                id: admin._id,
                email: admin.email,
                role: admin.role,
                account_status: admin.account_status,
            },
        });
    } catch (error) {
        console.error("Failed to create admin account:", error);

        return res.status(500).json({ success: false, message: "Failed to create admin account" });
    }
};

const getDashboardStats = async (req, res) => {
    try {
        const [
            approvedStartupUsers,
            approvedInvestorUsers,
            importedStartupApplications,
            importedCohortInvestors,
            pendingApplications,
            activeCohort,
            upcomingEvents,
            pendingInquiries,
            pendingConnections,
            cohortSelectionSummary,
        ] = await Promise.all([
            User.find({ role: "STARTUP", account_status: "APPROVED" }).distinct("_id"),
            User.find({ role: "INVESTOR", account_status: "APPROVED" }).distinct("_id"),
            CohortApplication.countDocuments(),
            CohortInvestor.countDocuments(),
            User.countDocuments({ account_status: "PENDING", role: { $in: ["STARTUP", "INVESTOR"] } }),
            Cohort.findOne({ status: "ACTIVE" }).sort({ year: -1 }),
            Event.countDocuments({ status: "UPCOMING" }),
            Inquiry.countDocuments({ status: "PENDING" }),
            ConnectionRequest.countDocuments({ status: { $in: ["UNDER_REVIEW", "PENDING"] } }),
            CohortSelectionSummary.findOne({ cohort_year: 2026 }).lean(),
        ]);
        const [registeredStartupProfiles, registeredInvestorProfiles] = await Promise.all([
            Startup.countDocuments({ user: { $in: approvedStartupUsers } }),
            Investor.countDocuments({ user: { $in: approvedInvestorUsers } }),
        ]);

        return res.json({
            success: true,
            data: {
                totalStartups: registeredStartupProfiles + importedStartupApplications,
                totalInvestors: registeredInvestorProfiles + importedCohortInvestors,
                pendingApplications,
                activeCohort,
                upcomingEvents,
                pendingInquiries,
                pendingConnections,
                roundOneSelected: cohortSelectionSummary?.round_1_count || 0,
                roundTwoSelected: cohortSelectionSummary?.round_2_count || 0,
                miniPitchParticipants: cohortSelectionSummary?.mini_pitch_count || 0,
                finalInvestorPitchParticipants: cohortSelectionSummary?.final_investor_pitch_count || 0,
            },
        });
    } catch (error) {
        console.error("Failed to retrieve dashboard stats:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve dashboard stats" });
    }
};

const getReports = async (req, res) => {
    try {
        const [approvedStartupUsers, approvedInvestorUsers] = await Promise.all([
            User.find({ role: "STARTUP", account_status: "APPROVED" }).distinct("_id"),
            User.find({ role: "INVESTOR", account_status: "APPROVED" }).distinct("_id"),
        ]);
        const [
            registeredStartups,
            approvedStartups,
            registeredInvestors,
            approvedInvestors,
            activeCohorts,
            totalEvents,
            investmentDiscussions,
            completedInvestments,
            completedAmountAgg,
        ] = await Promise.all([
            Startup.countDocuments(),
            Startup.countDocuments({ user: { $in: approvedStartupUsers } }),
            Investor.countDocuments(),
            Investor.countDocuments({ user: { $in: approvedInvestorUsers } }),
            Cohort.countDocuments({ status: "ACTIVE" }),
            Event.countDocuments(),
            InvestmentOpportunity.countDocuments({ status: { $in: ["INITIAL_DISCUSSION", "DUE_DILIGENCE", "NEGOTIATION"] } }),
            Investment.countDocuments({ $or: [
                { investment_status: { $in: ["COMPLETED", "PARTIALLY_INVESTED"] } },
                { investment_stage: { $in: ["COMPLETED", "ACTIVE"] } },
            ] }),
            Investment.aggregate([
                { $match: { $or: [
                    { investment_status: { $in: ["COMPLETED", "PARTIALLY_INVESTED"] } },
                    { investment_stage: { $in: ["COMPLETED", "ACTIVE"] } },
                ] } },
                { $group: {
                    _id: "$currency",
                    total: { $sum: { $cond: [{ $gt: ["$amount_invested", 0] }, "$amount_invested", "$amount"] } },
                } },
            ]),
        ]);
        const amountsByCurrency = Object.fromEntries(completedAmountAgg.map((item) => [item._id || "LKR", item.total]));

        return res.json({
            success: true,
            data: {
                registeredStartups,
                approvedStartups,
                registeredInvestors,
                approvedInvestors,
                activeCohorts,
                totalEvents,
                investmentDiscussions,
                completedInvestments,
                totalInvestmentAmountLKR: amountsByCurrency.LKR || 0,
                totalInvestmentAmountUSD: amountsByCurrency.USD || 0,
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to generate reports" });
    }
};

const getAdminActivity = async (req, res) => {
    try {
        const activity = await AdminActivity.find()
            .populate("admin", "email")
            .sort({ createdAt: -1 })
            .limit(200);

        return res.json({ success: true, data: activity });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve admin activity" });
    }
};

module.exports = {
    createCohort,
    getCohorts,
    getCohort,
    updateCohort,
    addStartupToCohort,
    addInvestorToCohort,
    getPendingApplications,
    getCohortApplications,
    getCohortInvestors,
    updateCohortInvestor,
    requestApplicationInformation,
    approveUser,
    rejectUser,
    setUserStatus,
    getAdmins,
    createAdminAccount,
    getDashboardStats,
    getReports,
    getAdminActivity,
};
