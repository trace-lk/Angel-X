const mongoose = require("mongoose");
const ConnectionRequest = require("../models/ConnectionRequest");
const InvestmentOpportunity = require("../models/InvestmentOpportunity");
const User = require("../models/User");
const Startup = require("../models/Startup");
const Investor = require("../models/Investor");
const CohortApplication = require("../models/CohortApplication");
const { notifyUser, notifyUsers, logAdminActivity } = require("../services/notificationService");
const { sendEmail } = require("../services/emailService");
const escapeHtml = (value) => String(value || "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[character]));

const isApprovedIntroduction = (connection) =>
    connection.status === "ACCEPTED" &&
    connection.investor_consent === true &&
    connection.startup_consent === true;

const participantView = (user, canDisclose) => {
    if (!user) return null;
    return canDisclose
        ? { _id: user._id, email: user.email, role: user.role }
        : { role: user.role };
};

const investorProfileView = (investor) => {
    if (!investor) return undefined;
    return {
        full_name: investor.full_name,
        organization: investor.organization,
        designation: investor.designation,
        location: investor.location,
        country: investor.country,
        city: investor.city,
        bio: investor.bio,
        investment_experience: investor.investment_experience,
        has_prior_investment_experience: investor.has_prior_investment_experience,
        investment_domains: investor.investment_domains,
        investment_domain_other: investor.investment_domain_other,
        preferred_sectors: investor.preferred_sectors,
        preferred_sector_other: investor.preferred_sector_other,
        investment_stages: investor.investment_stages,
        investment_stage_other: investor.investment_stage_other,
        investment_ticket_size: investor.investment_ticket_size,
        investment_ticket_size_other: investor.investment_ticket_size_other,
        investment_range_min: investor.investment_range_min,
        investment_range_max: investor.investment_range_max,
        investment_capacity: investor.investment_capacity,
        geographic_interests: investor.geographic_interests,
        geographic_interest_other: investor.geographic_interest_other,
        areas_of_expertise: investor.areas_of_expertise,
        expertise_other: investor.expertise_other,
        strategic_contributions: investor.strategic_contributions,
        strategic_support_other: investor.strategic_support_other,
    };
};

const memberView = (connection, userId, investorProfile) => {
    const disclose = isApprovedIntroduction(connection);
    const requesterIsViewer = String(connection.requester?._id || connection.requester) === String(userId);
    const targetIsViewer = String(connection.target?._id || connection.target) === String(userId);
    const curatedStartupViewer = connection.source === "ANGEL_X" &&
        targetIsViewer &&
        connection.target?.role === "STARTUP" &&
        connection.requester?.role === "INVESTOR";
    const canViewInvestorProfile = curatedStartupViewer &&
        connection.investor_consent === true &&
        ["STARTUP_CONSENT_PENDING", "ACCEPTED"].includes(connection.status);
    return {
        _id: connection._id,
        requester: participantView(connection.requester, (disclose && !curatedStartupViewer) || requesterIsViewer),
        target: participantView(connection.target, disclose || targetIsViewer),
        investor_profile: canViewInvestorProfile ? investorProfileView(investorProfile) : undefined,
        cohort_application: connection.cohort_application
            ? {
                _id: connection.cohort_application._id,
                business_name: connection.cohort_application.business_name,
                cohort_year: connection.cohort_application.cohort_year,
            }
            : undefined,
        reason: requesterIsViewer || disclose ? connection.reason : undefined,
        source: connection.source,
        status: connection.status,
        startup_consent: targetIsViewer ? connection.startup_consent : undefined,
        contact_requested_at: curatedStartupViewer && disclose ? connection.contact_requested_at : undefined,
        createdAt: connection.createdAt,
        updatedAt: connection.updatedAt,
    };
};

const getConnections = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid user ID" });
        }
        if (req.user.role !== "TRACE ADMIN" && String(req.user.id) !== String(id)) {
            return res.status(404).json({ success: false, message: "Connection history not found" });
        }
        const connections = await ConnectionRequest.find({
            $or: [{ requester: id }, { target: id }],
        })
            .populate("requester", "email role")
            .populate("target", "email role")
            .populate("cohort_application", "business_name cohort_year")
            .sort({ createdAt: -1 });
        let data = connections;
        if (req.user.role !== "TRACE ADMIN") {
            const curatedConnections = connections.filter((connection) =>
                req.user.role === "STARTUP" &&
                connection.source === "ANGEL_X" &&
                String(connection.target?._id || connection.target) === String(req.user.id) &&
                connection.investor_consent === true &&
                ["STARTUP_CONSENT_PENDING", "ACCEPTED"].includes(connection.status)
            );
            const investorUserIds = curatedConnections.map((connection) => connection.requester?._id || connection.requester);
            const investors = investorUserIds.length
                ? await Investor.find({ user: { $in: investorUserIds } })
                    .select("user full_name organization designation location country city bio investment_experience has_prior_investment_experience investment_domains investment_domain_other preferred_sectors preferred_sector_other investment_stages investment_stage_other investment_ticket_size investment_ticket_size_other investment_range_min investment_range_max investment_capacity geographic_interests geographic_interest_other areas_of_expertise expertise_other strategic_contributions strategic_support_other")
                    .lean()
                : [];
            const investorsByUser = new Map(investors.map((investor) => [String(investor.user), investor]));
            data = connections.map((connection) => {
                const requesterId = String(connection.requester?._id || connection.requester);
                return memberView(connection, req.user.id, investorsByUser.get(requesterId));
            });
        }
        return res.json({ success: true, data });
    } catch (error) {
        console.error("Failed to retrieve connections:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve connections" });
    }
};

const getMyConnections = async (req, res) => {
    req.params.id = req.user.id;
    return getConnections(req, res);
};

const createConnectionRequest = async (req, res) => {
    try {
        const {
            target,
            cohort_application: cohortApplicationId,
            reason,
            source = "ANGEL_X",
            investor_consent,
        } = req.body;
        const hasStartupTarget = Boolean(target);
        const hasCohortApplicationTarget = Boolean(cohortApplicationId);
        const requesterIsStartup = req.user.role === "STARTUP";
        if (requesterIsStartup && source !== "ANGEL_X") {
            return res.status(403).json({ success: false, message: "Startups can request introductions to Angel X curated startups only" });
        }
        if (hasStartupTarget === hasCohortApplicationTarget) {
            return res.status(400).json({ success: false, message: "Provide exactly one startup to contact" });
        }
        if (!["ANGEL_X", "TRACE_NETWORK"].includes(source)) {
            return res.status(400).json({ success: false, message: "Invalid interest source" });
        }
        if (investor_consent !== true) {
            return res.status(400).json({
                success: false,
                message: "Confirm that TRACE may share your identity if an introduction is approved",
            });
        }

        let startup;
        let targetUser;
        let cohortApplication;
        if (hasCohortApplicationTarget) {
            if (source !== "ANGEL_X" || !mongoose.Types.ObjectId.isValid(cohortApplicationId)) {
                return res.status(400).json({ success: false, message: "Invalid curated startup request" });
            }
            cohortApplication = await CohortApplication.findById(cohortApplicationId).select("_id");
            if (!cohortApplication) {
                return res.status(404).json({ success: false, message: "Startup not found" });
            }
        } else {
            if (!mongoose.Types.ObjectId.isValid(target)) {
                return res.status(400).json({ success: false, message: "A valid startup is required" });
            }
            startup = await Startup.findById(target);
            targetUser = startup
                ? await User.findOne({ _id: startup.user, role: "STARTUP", account_status: "APPROVED" }).select("_id role")
                : null;
            if (!targetUser || !startup || !startup.investor_visibility_consent || String(targetUser._id) === String(req.user.id)) {
                return res.status(404).json({ success: false, message: "Startup not found" });
            }

            const isVisibleInDirectory = ["ANGEL_X_CURATED", "TRACE_NETWORK", "BOTH"].includes(startup.investor_directory_visibility);
            if (!isVisibleInDirectory) {
                return res.status(404).json({ success: false, message: "Startup not found" });
            }
        }

        const duplicateFilter = {
            requester: req.user.id,
            status: { $nin: ["REJECTED", "CLOSED"] },
        };
        if (cohortApplication) duplicateFilter.cohort_application = cohortApplication._id;
        else duplicateFilter.target = targetUser._id;
        const duplicate = await ConnectionRequest.findOne(duplicateFilter);
        if (duplicate) {
            return res.status(409).json({ success: false, message: "An active interest request already exists" });
        }

        const connectionData = {
            requester: req.user.id,
            source,
            reason: String(reason || "Investor interest").trim().slice(0, 2000),
            status: "UNDER_REVIEW",
            investor_consent: true,
            investor_consented_at: new Date(),
        };
        if (cohortApplication) connectionData.cohort_application = cohortApplication._id;
        else connectionData.target = targetUser._id;
        const connection = await ConnectionRequest.create(connectionData);

        const admins = await User.find({ role: "TRACE ADMIN", account_status: "APPROVED" }).select("_id");
        const requestType = requesterIsStartup ? "startup connection" : "Angel interest";
        const notifications = [
            notifyUsers(admins.map((admin) => admin._id), {
                title: cohortApplication ? "New Startup Contact Request" : requesterIsStartup ? "New Startup Connection Request" : "New Angel Interest",
                message: cohortApplication
                    ? `${requesterIsStartup ? "A startup" : "An Angel"} requested contact details for an Angel X finalist. Review it in Connection Requests.`
                    : `A TRACE ${requestType} was submitted. Review the request and recipient access in Connection Requests.`,
                notification_type: "CONNECTION",
                related_id: connection._id,
            }),
        ];
        if (targetUser) {
            notifications.push(notifyUser({
                user: targetUser._id,
                title: requesterIsStartup ? "Startup Connection Request Received" : "Angel Interest Received",
                message: requesterIsStartup
                    ? "Another Angel X startup requested a connection. TRACE will review it before sharing contact details."
                    : "An Angel expressed interest in your startup. TRACE will review the request before sharing identities.",
                notification_type: "CONNECTION",
                related_id: connection._id,
            }));
        }
        await Promise.all(notifications);

        return res.status(201).json({
            success: true,
            message: cohortApplication
                ? "Your contact request has been sent to TRACE for review"
                : "Your interest has been sent to TRACE for review",
            data: connection,
        });
    } catch (error) {
        console.error("Failed to create investor interest:", error);
        return res.status(500).json({ success: false, message: "Failed to create Angel interest" });
    }
};

const getAllConnections = async (req, res) => {
    try {
        const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
        const source = typeof req.query.source === "string" ? req.query.source.trim() : "";
        const filter = {};
        if (status) filter.status = status;
        if (source) filter.source = source;
        const connections = await ConnectionRequest.find(filter)
            .populate("requester", "email role")
            .populate("target", "email role")
            .populate("cohort_application", "business_name cohort_year contact_email submission_email phone")
            .sort({ createdAt: -1 });
        const requesterIds = [...new Set(connections.map((connection) => String(connection.requester?._id || connection.requester)))];
        const investors = await Investor.find({ user: { $in: requesterIds } }).select("user nda_status").lean();
        const ndaByUser = new Map(investors.map((investor) => [String(investor.user), investor.nda_status || "PENDING"]));
        const targetIds = [...new Set(connections.map((connection) => connection.target?._id || connection.target).filter(Boolean).map(String))];
        const startupProfiles = await Startup.find({ user: { $in: targetIds } }).select("user startup_name").lean();
        const startupByUser = new Map(startupProfiles.map((startup) => [String(startup.user), startup]));
        return res.json({
            success: true,
            data: connections.map((connection) => ({
                ...connection.toObject(),
                requester_nda_status: ndaByUser.get(String(connection.requester?._id || connection.requester)) || "NOT_APPLICABLE",
                target_startup_name: startupByUser.get(String(connection.target?._id || connection.target))?.startup_name,
            })),
        });
    } catch (error) {
        console.error("Failed to retrieve connection requests:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve connection requests" });
    }
};

const reviewConnection = async (req, res, status) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid connection ID" });
        }
        const connection = await ConnectionRequest.findById(req.params.id)
            .populate("requester", "email role")
            .populate("target", "email role")
            .populate("cohort_application", "business_name cohort_year");
        if (!connection) return res.status(404).json({ success: false, message: "Connection request not found" });
        if (!["UNDER_REVIEW", "PENDING", "INTEREST_EXPRESSED"].includes(connection.status)) {
            return res.status(409).json({ success: false, message: "This request has already been reviewed" });
        }

        const requesterInvestor = connection.requester.role === "INVESTOR"
            ? await Investor.findOne({ user: connection.requester._id || connection.requester }).select("_id nda_status")
            : null;
        const requesterHasSignedNda = requesterInvestor?.nda_status === "SIGNED";
        if (status === "ACCEPTED" && connection.requester.role === "INVESTOR" && !requesterHasSignedNda) {
            return res.status(409).json({ success: false, message: "This Angel has not signed the NDA. Reject the request and notify them by email." });
        }

        const isCohortApplicationRequest = Boolean(connection.cohort_application);
        connection.status = status === "ACCEPTED" ? "ACCEPTED" : "REJECTED";
        if (status === "ACCEPTED") {
            connection.startup_consent = true;
            connection.startup_consented_at = new Date();
        }
        connection.reviewed_by = req.user.id;
        connection.reviewed_at = new Date();
        if (req.body.admin_notes !== undefined) connection.admin_notes = String(req.body.admin_notes).slice(0, 2000);
        else if (status === "REJECTED" && connection.requester.role === "INVESTOR" && !requesterHasSignedNda) connection.admin_notes = "NDA was not signed at the time of admin review.";
        await connection.save();

        if (status === "ACCEPTED" && !isCohortApplicationRequest && requesterInvestor) {
            const [startup, investor] = await Promise.all([
                Startup.findOne({ user: connection.target._id }).select("_id"),
                Investor.findById(requesterInvestor._id).select("_id"),
            ]);
            if (startup && investor) {
                await InvestmentOpportunity.updateOne(
                    { connection: connection._id },
                    { $setOnInsert: { startup: startup._id, investor: investor._id, connection: connection._id, status: "INTRODUCTION_REQUESTED" } },
                    { upsert: true }
                );
            }
        }

        let emailSent = false;
        let emailError;
        if (status === "REJECTED" && connection.requester.email) {
            const reason = connection.admin_notes || (
                connection.requester.role === "INVESTOR" && !requesterHasSignedNda
                    ? "The TRACE NDA was not signed at the time of review."
                    : "TRACE is unable to proceed with this introduction request."
            );
            const startupName = connection.cohort_application?.business_name || "the startup";
            const needsNda = connection.requester.role === "INVESTOR" && !requesterHasSignedNda;
            try {
                await sendEmail({
                    to: connection.requester.email,
                    subject: "Update on your Angel X connection request",
                    text: `Your request to connect with ${startupName} was declined. ${reason}${needsNda ? " Please sign the TRACE NDA in Documents before submitting another introduction request." : " If you have questions, please contact TRACE."}`,
                    html: `<p>Your request to connect with <strong>${escapeHtml(startupName)}</strong> was declined.</p><p>${escapeHtml(reason)}</p>${needsNda ? "<p>Please sign the TRACE NDA in Documents before submitting another introduction request.</p>" : "<p>If you have questions, please contact TRACE.</p>"}`,
                });
                emailSent = true;
            } catch (error) {
                emailError = error.message;
                console.error("Failed to email Angel about rejected connection request:", error.message);
            }
        }

        if (!isCohortApplicationRequest) {
            await notifyUser({
                user: connection.target._id,
                title: status === "ACCEPTED" ? "Connection Request Approved" : "Connection Request Rejected",
                message: status === "ACCEPTED"
                    ? "TRACE approved a connection request. Contact details are now available to the requester."
                    : "TRACE reviewed a connection request and will not proceed with an introduction.",
                notification_type: "CONNECTION",
                related_id: connection._id,
            });
        }
        await notifyUser({
            user: connection.requester._id,
            title: status === "ACCEPTED" ? "Connection Request Approved" : "Connection Request Update",
            message: status === "ACCEPTED"
                ? (isCohortApplicationRequest
                    ? "TRACE approved your contact request. The founder name and contact details are now available in the startup profile."
                    : "TRACE approved your connection request. The startup founder contact details are now available in its profile.")
                : "TRACE has reviewed your interest and will not proceed with an introduction.",
            notification_type: "CONNECTION",
            related_id: connection._id,
        });
        await logAdminActivity({
            admin: req.user.id,
            action: status === "ACCEPTED" ? "APPROVED_INVESTOR_INTEREST" : "REJECTED_INVESTOR_INTEREST",
            details: `Connection request ${connection._id}`,
            related_id: connection._id,
        });
        return res.json({ success: true, message: "Angel interest reviewed", data: connection, email_sent: emailSent, email_error: emailError });
    } catch (error) {
        console.error("Failed to review investor interest:", error);
        return res.status(500).json({ success: false, message: "Failed to review Angel interest" });
    }
};

const recordStartupConsent = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid connection ID" });
        }
        const connection = await ConnectionRequest.findOne({
            _id: req.params.id,
            target: req.user.id,
            status: "STARTUP_CONSENT_PENDING",
        });
        if (!connection) return res.status(404).json({ success: false, message: "Consent request not found" });
        if (req.body.consent !== true && req.body.consent !== false) {
            return res.status(400).json({ success: false, message: "A consent decision is required" });
        }

        let startup;
        let investor;
        if (req.body.consent) {
            [startup, investor] = await Promise.all([
                Startup.findOne({ user: connection.target }).select("_id"),
                Investor.findOne({ user: connection.requester }).select("_id"),
            ]);
            if (!startup || !investor) {
                return res.status(409).json({ success: false, message: "Participant profile is unavailable" });
            }
        }

        connection.startup_consent = req.body.consent;
        connection.startup_consented_at = new Date();
        connection.status = req.body.consent ? "ACCEPTED" : "REJECTED";
        await connection.save();

        if (req.body.consent) {
            await InvestmentOpportunity.updateOne(
                { connection: connection._id },
                {
                    $setOnInsert: {
                        startup: startup._id,
                        investor: investor._id,
                        connection: connection._id,
                        status: "INTRODUCTION_REQUESTED",
                    },
                },
                { upsert: true }
            );
        }

        await notifyUser({
            user: connection.requester,
            title: req.body.consent ? "Startup Consented to Introduction" : "Startup Declined Introduction",
            message: req.body.consent
                ? "The startup consented. TRACE will complete the introduction and share authorised contact details."
                : "The startup did not consent to an introduction. Contact details remain private.",
            notification_type: "CONNECTION",
            related_id: connection._id,
        });
        await notifyUser({
            user: connection.target,
            title: "Consent Decision Recorded",
            message: req.body.consent
                ? "Your consent was recorded. TRACE will coordinate the introduction."
                : "Your decision was recorded. No contact details will be shared.",
            notification_type: "CONNECTION",
            related_id: connection._id,
        });
        return res.json({ success: true, message: "Consent decision recorded", data: connection });
    } catch (error) {
        console.error("Failed to record startup consent:", error);
        return res.status(500).json({ success: false, message: "Failed to record consent" });
    }
};

const requestInvestorContact = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid connection ID" });
        }
        const connection = await ConnectionRequest.findOne({
            _id: req.params.id,
            target: req.user.id,
            source: "ANGEL_X",
            status: "ACCEPTED",
            investor_consent: true,
            startup_consent: true,
        });
        if (!connection) {
            return res.status(404).json({ success: false, message: "Approved curated introduction not found" });
        }
        if (connection.contact_requested_at) {
            return res.status(409).json({ success: false, message: "Contact details have already been requested from TRACE" });
        }
        const [startup, investor, admins] = await Promise.all([
            Startup.findOne({ user: req.user.id }).select("startup_name"),
            Investor.findOne({ user: connection.requester }).select("full_name"),
            User.find({ role: "TRACE ADMIN", account_status: "APPROVED" }).select("_id"),
        ]);
        if (!startup || !investor) {
            return res.status(409).json({ success: false, message: "Participant profile is unavailable" });
        }

        connection.contact_requested_at = new Date();
        await connection.save();
        await notifyUsers(admins.map((admin) => admin._id), {
            title: "Startup Requested Angel Contact",
            message: `${startup.startup_name} requested contact details for Angel ${investor.full_name}. Please coordinate the introduction manually.`,
            notification_type: "CONNECTION",
            related_id: connection._id,
        });
        return res.json({
            success: true,
            message: "TRACE has been notified to coordinate the contact manually",
            data: { contact_requested_at: connection.contact_requested_at },
        });
    } catch (error) {
        console.error("Failed to request investor contact:", error);
        return res.status(500).json({ success: false, message: "Failed to request Angel contact" });
    }
};

const approveConnection = (req, res) => reviewConnection(req, res, "ACCEPTED");
const rejectConnection = (req, res) => reviewConnection(req, res, "REJECTED");

module.exports = {
    getConnections,
    getMyConnections,
    createConnectionRequest,
    getAllConnections,
    approveConnection,
    rejectConnection,
    recordStartupConsent,
    requestInvestorContact,
};
