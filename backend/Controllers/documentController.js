const os = require("os");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Document = require("../models/Document");
const ConnectionRequest = require("../models/ConnectionRequest");
const Event = require("../models/Event");
const Inquiry = require("../models/Inquiry");
const PitchSubmission = require("../models/PitchSubmission");
const Startup = require("../models/Startup");
const Investor = require("../models/Investor");
const User = require("../models/User");
const { notifyUsers, notifyUser, logAdminActivity } = require("../services/notificationService");

const sameId = (left, right) => String(left?._id || left) === String(right?._id || right);

const canAccessDocument = (doc, userId, role) => {
    if (role === "TRACE ADMIN") return true;
    if (["NDA", "MOU"].includes(doc.category)) {
        return doc.uploaded_by?.role === "TRACE ADMIN" &&
            (doc.visible_to || []).some((id) => sameId(id, userId));
    }
    if (role === "INVESTOR") {
        return false;
    }
    if (sameId(doc.owner, userId) || sameId(doc.uploaded_by, userId)) return true;
    return (doc.visible_to || []).some((id) => sameId(id, userId));
};

const memberDocumentView = (document, userId, role) => {
    const data = document.toObject();
    if (role === "TRACE ADMIN" || sameId(document.owner, userId) || sameId(document.uploaded_by, userId)) {
        return data;
    }
    data.uploaded_by = data.uploaded_by?._id || data.uploaded_by;
    data.visible_to = [];
    data.signed_by = (data.signed_by || []).filter((id) => sameId(id, userId));
    data.related_startup = null;
    data.related_investor = null;
    return data;
};

const parseRecipients = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value === "string" && value.trim()) return value.split(",").map((id) => id.trim());
    return [];
};

const validateRecipients = async (userId, role, recipientIds) => {
    const uniqueIds = [...new Set(recipientIds)];
    if (uniqueIds.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
        return { error: "One or more document recipients are invalid" };
    }
    if (!uniqueIds.length) return { recipients: [] };
    const approvedUsers = await User.find({
        _id: { $in: uniqueIds },
        account_status: "APPROVED",
        ...(role === "TRACE ADMIN" ? { role: "INVESTOR" } : {}),
    }).select("_id");
    if (approvedUsers.length !== uniqueIds.length) {
        return {
            error: role === "TRACE ADMIN"
                ? "All recipients must be approved investors"
                : "All recipients must be approved platform members",
        };
    }
    if (role === "TRACE ADMIN") return { recipients: uniqueIds };

    for (const recipient of uniqueIds) {
        const connection = await ConnectionRequest.exists({
            status: "ACCEPTED",
            investor_consent: true,
            startup_consent: true,
            $or: [
                { requester: userId, target: recipient },
                { requester: recipient, target: userId },
            ],
        });
        if (!connection) return { error: "Documents can only be shared with a participant in an approved TRACE introduction" };
    }
    return { recipients: uniqueIds };
};

const validateDocumentLinks = async (userId, role, relatedStartupId, relatedInvestorId) => {
    if (role === "TRACE ADMIN") return {};
    let startup = null;
    let investor = null;
    if (relatedStartupId) {
        if (!mongoose.Types.ObjectId.isValid(relatedStartupId)) return { error: "Related startup is invalid" };
        startup = await Startup.findById(relatedStartupId).select("user");
        if (!startup) return { error: "Related startup was not found" };
    }
    if (relatedInvestorId) {
        if (!mongoose.Types.ObjectId.isValid(relatedInvestorId)) return { error: "Related investor is invalid" };
        investor = await Investor.findById(relatedInvestorId).select("user");
        if (!investor) return { error: "Related investor was not found" };
    }
    if (role === "STARTUP") {
        const ownStartup = await Startup.findOne({ user: userId }).select("_id");
        if (relatedStartupId && String(ownStartup?._id) !== String(relatedStartupId)) {
            return { error: "You can only link documents to your own startup" };
        }
    }
    if (role === "INVESTOR") {
        const ownInvestor = await Investor.findOne({ user: userId }).select("_id");
        if (relatedInvestorId && String(ownInvestor?._id) !== String(relatedInvestorId)) {
            return { error: "You can only link documents to your own Angel profile" };
        }
    }
    if (startup && investor) {
        const connection = await ConnectionRequest.exists({
            status: "ACCEPTED",
            investor_consent: true,
            startup_consent: true,
            requester: investor.user,
            target: startup.user,
        });
        if (!connection) return { error: "Startup and investor must have an approved TRACE introduction" };
    } else if (role === "STARTUP" && investor) {
        const connection = await ConnectionRequest.exists({
            status: "ACCEPTED",
            investor_consent: true,
            startup_consent: true,
            requester: investor.user,
            target: userId,
        });
        if (!connection) return { error: "Angel profile can only be linked after an approved TRACE introduction" };
    } else if (role === "INVESTOR" && startup) {
        const connection = await ConnectionRequest.exists({
            status: "ACCEPTED",
            investor_consent: true,
            startup_consent: true,
            requester: userId,
            target: startup.user,
        });
        if (!connection) return { error: "Startup profile can only be linked after an approved TRACE introduction" };
    }
    return {};
};

const uploadDocument = async (req, res) => {
    try {
        if (req.user.role !== "TRACE ADMIN") {
            return res.status(403).json({ success: false, message: "Only TRACE admins can upload documents" });
        }
        if (!req.file) return res.status(400).json({ success: false, message: "A file is required" });
        const { title, category, related_startup, related_investor, visible_to } = req.body;
        if (!["NDA", "MOU"].includes(category)) {
            return res.status(400).json({ success: false, message: "Only NDAs and MOUs can be uploaded here" });
        }
        const links = await validateDocumentLinks(req.user.id, req.user.role, related_startup, related_investor);
        if (links.error) return res.status(400).json({ success: false, message: links.error });
        const recipients = await validateRecipients(req.user.id, req.user.role, parseRecipients(visible_to));
        if (recipients.error) return res.status(400).json({ success: false, message: recipients.error });
        if (!recipients.recipients.length) {
            return res.status(400).json({ success: false, message: "Select at least one Angel to share this document with" });
        }
        const document = await Document.create({
            title: title || req.file.originalname,
            category,
            file_url: `/uploads/${req.file.filename}`,
            file_name: req.file.originalname,
            mime_type: req.file.mimetype,
            owner: req.user.id,
            uploaded_by: req.user.id,
            related_startup: related_startup || undefined,
            related_investor: related_investor || undefined,
            visible_to: recipients.recipients,
            status: "VERIFIED",
        });
        if (recipients.recipients.length) {
            await notifyUsers(recipients.recipients, {
                title: "New Document Available",
                message: `A new ${category || "document"} has been shared with you.`,
                notification_type: "DOCUMENT",
                related_id: document._id,
            });
        }
        return res.status(201).json({ success: true, message: "Document uploaded", data: document });
    } catch (error) {
        console.error("Failed to upload document:", error);
        return res.status(500).json({ success: false, message: "Failed to upload document" });
    }
};

const shareDocument = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid document ID" });
        }
        const document = await Document.findById(req.params.id).populate("uploaded_by", "role");
        if (!document) return res.status(404).json({ success: false, message: "Document not found" });
        if (req.user.role !== "TRACE ADMIN") {
            return res.status(404).json({ success: false, message: "Document not found" });
        }
        if (!["NDA", "MOU"].includes(document.category) || document.uploaded_by?.role !== "TRACE ADMIN") {
            return res.status(400).json({ success: false, message: "Only NDAs and MOUs can be shared here" });
        }
        const recipients = await validateRecipients(req.user.id, req.user.role, parseRecipients(req.body.visible_to));
        if (recipients.error) return res.status(400).json({ success: false, message: recipients.error });
        document.visible_to = recipients.recipients;
        document.signed_by = document.signed_by.filter((id) =>
            recipients.recipients.some((recipient) => sameId(recipient, id))
        );
        document.status = recipients.recipients.length &&
            recipients.recipients.every((recipient) =>
                document.signed_by.some((signedBy) => sameId(signedBy, recipient))
            )
            ? "SIGNED"
            : "VERIFIED";
        await document.save();
        if (recipients.recipients.length) {
            await notifyUsers(recipients.recipients, {
                title: "New Document Available",
                message: `A document titled "${document.title}" has been shared with you.`,
                notification_type: "DOCUMENT",
                related_id: document._id,
            });
        }
        return res.json({ success: true, message: "Document sharing updated", data: document });
    } catch (error) {
        console.error("Failed to share document:", error);
        return res.status(500).json({ success: false, message: "Failed to share document" });
    }
};

const getMyDocuments = async (req, res) => {
    try {
        const filter = {
            $or: [{ owner: req.user.id }, { uploaded_by: req.user.id }, { visible_to: req.user.id }],
        };
        const requestedCategory = typeof req.query.category === "string" ? req.query.category.trim() : "";
        if (req.user.role === "INVESTOR") {
            filter.category = requestedCategory && ["NDA", "MOU"].includes(requestedCategory)
                ? requestedCategory
                : { $in: ["NDA", "MOU"] };
        } else if (requestedCategory) {
            filter.category = requestedCategory;
        }
        const documents = await Document.find(filter)
            .populate("owner", "email role")
            .populate("uploaded_by", "role")
            .populate("related_startup", "startup_name")
            .populate("related_investor", "full_name")
            .sort({ createdAt: -1 });
        return res.json({
            success: true,
            data: documents
                .filter((document) => canAccessDocument(document, req.user.id, req.user.role))
                .map((document) => memberDocumentView(document, req.user.id, req.user.role)),
        });
    } catch (error) {
        console.error("Failed to retrieve member documents:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve documents" });
    }
};

const getAllDocuments = async (req, res) => {
    try {
        const requestedCategory = typeof req.query.category === "string" ? req.query.category.trim() : "";
        const filter = requestedCategory ? { category: requestedCategory } : {};
        const documents = await Document.find(filter)
            .populate("owner", "email role")
            .populate("related_startup", "startup_name")
            .populate("related_investor", "full_name")
            .sort({ createdAt: -1 });
        return res.json({ success: true, data: documents });
    } catch (error) {
        console.error("Failed to retrieve platform documents:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve documents" });
    }
};

const getDocument = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid document ID" });
        }
        const document = await Document.findById(req.params.id).populate("uploaded_by", "role");
        if (!document) return res.status(404).json({ success: false, message: "Document not found" });
        if (!canAccessDocument(document, req.user.id, req.user.role)) {
            return res.status(404).json({ success: false, message: "Document not found" });
        }
        return res.json({
            success: true,
            data: memberDocumentView(document, req.user.id, req.user.role),
        });
    } catch (error) {
        console.error("Failed to retrieve document:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve document" });
    }
};

const signDocument = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid document ID" });
        }
        const document = await Document.findById(req.params.id).populate("uploaded_by", "role");
        if (!document || !canAccessDocument(document, req.user.id, req.user.role)) {
            return res.status(404).json({ success: false, message: "Document not found" });
        }
        if (!["NDA", "MOU"].includes(document.category)) {
            return res.status(400).json({ success: false, message: "Only NDAs and MOUs can be signed" });
        }
        if (document.status !== "VERIFIED") {
            return res.status(409).json({ success: false, message: "TRACE must verify this document before it can be signed" });
        }
        const isDocumentParty = sameId(document.owner, req.user.id) ||
            (document.visible_to || []).some((id) => sameId(id, req.user.id));
        if (!isDocumentParty) {
            return res.status(403).json({ success: false, message: "Only document parties can sign" });
        }
        if (!document.signed_by.some((id) => sameId(id, req.user.id))) {
            document.signed_by.push(req.user.id);
        }
        const owner = await User.findById(document.owner).select("role");
        const requiredSigners = [
            ...(owner?.role === "TRACE ADMIN" ? [] : [document.owner]),
            ...(document.visible_to || []),
        ];
        document.status = requiredSigners.every((id) =>
            document.signed_by.some((signedBy) => sameId(signedBy, id))
        ) ? "SIGNED" : "VERIFIED";
        await document.save();
        if (document.category === "NDA" && document.status === "SIGNED") {
            const signedUserIds = [document.owner, ...(document.visible_to || [])];
            const users = await User.find({ _id: { $in: signedUserIds } }).select("_id role").lean();
            const investorUserIds = users.filter((user) => user.role === "INVESTOR").map((user) => user._id);
            const startupUserIds = users.filter((user) => user.role === "STARTUP").map((user) => user._id);
            await Promise.all([
                Investor.updateMany({ user: { $in: investorUserIds } }, { $set: { nda_status: "SIGNED" } }),
                Startup.updateMany({ user: { $in: startupUserIds } }, { $set: { nda_status: "SIGNED" } }),
            ]);
        }
        return res.json({
            success: true,
            message: "Signature recorded",
            data: memberDocumentView(document, req.user.id, req.user.role),
        });
    } catch (error) {
        console.error("Failed to sign document:", error);
        return res.status(500).json({ success: false, message: "Failed to sign document" });
    }
};

const reviewDocument = async (req, res) => {
    try {
        const { status, review_notes } = req.body;
        if (!["UNDER_REVIEW", "VERIFIED", "REJECTED", "RESUBMISSION_REQUIRED"].includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid document review status" });
        }
        const document = await Document.findById(req.params.id);
        if (!document || !["NDA", "MOU"].includes(document.category)) {
            return res.status(404).json({ success: false, message: "Confidential document not found" });
        }
        document.status = status;
        document.reviewed_by = req.user.id;
        document.reviewed_at = new Date();
        document.review_notes = String(review_notes || "").slice(0, 2000);
        await document.save();
        await notifyUser({
            user: document.owner,
            title: "Confidential Document Reviewed",
            message: `TRACE updated your ${document.category} review status to ${status.toLowerCase().replace(/_/g, " ")}.`,
            notification_type: "DOCUMENT",
            related_id: document._id,
        });
        await logAdminActivity({
            admin: req.user.id,
            action: "REVIEWED_CONFIDENTIAL_DOCUMENT",
            details: `Document ${document._id}: ${status}`,
            related_id: document._id,
        });
        return res.json({ success: true, message: "Document review saved", data: document });
    } catch (error) {
        console.error("Failed to review confidential document:", error);
        return res.status(500).json({ success: false, message: "Failed to review document" });
    }
};

const serveUpload = async (req, res) => {
    try {
        const filename = req.params.filename;
        if (!filename || path.basename(filename) !== filename || !/^[A-Za-z0-9._-]+$/.test(filename)) {
            return res.status(404).end();
        }
        const fileUrl = `/uploads/${filename}`;
        const filePath = process.env.VERCEL
            ? path.join(os.tmpdir(), "angelx-uploads", filename)
            : path.join(__dirname, "..", "uploads", filename);
        if (!fs.existsSync(filePath)) return res.status(404).end();

        let user = null;
        const authHeader = req.headers.authorization || "";
        if (authHeader.startsWith("Bearer ")) {
            try {
                const decoded = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET);
                user = await User.findById(decoded.id).select("_id role account_status token_version");
                if (!user || user.account_status !== "APPROVED" || (decoded.tv !== undefined && (user.token_version || 0) !== decoded.tv)) user = null;
            } catch {
                user = null;
            }
        }

        const document = await Document.findOne({ file_url: fileUrl }).populate("uploaded_by", "role");
        if (document) {
            if (!user || !canAccessDocument(document, user._id, user.role)) {
                return res.status(user ? 404 : 401).end();
            }
            return res.download(filePath, document.file_name || filename);
        }

        const pitch = await PitchSubmission.findOne({ file_url: fileUrl }).populate("startup");
        if (pitch) {
            const isOwner = user && sameId(pitch.startup?.user, user._id);
            const isAdmin = user?.role === "TRACE ADMIN";
            if (!isOwner && !isAdmin) return res.status(user ? 404 : 401).end();
            return res.download(filePath, pitch.file_name || filename);
        }

        const startupLogo = await Startup.findOne({ logo_url: fileUrl })
            .populate("user", "role account_status")
            .select("user cohort investor_visibility_consent investor_directory_visibility evaluation_status");
        if (startupLogo) {
            const isOwner = user && sameId(startupLogo.user?._id, user._id);
            const isAdmin = user?.role === "TRACE ADMIN";
            let memberCanView = isOwner || isAdmin;
            if (user?.role === "STARTUP" && startupLogo.user?.account_status === "APPROVED") {
                const viewer = await Startup.findOne({ user: user._id }).select("cohort");
                memberCanView ||= Boolean(viewer?.cohort && String(viewer.cohort) === String(startupLogo.cohort));
            }
            if (user?.role === "INVESTOR" && startupLogo.user?.account_status === "APPROVED") {
                memberCanView ||= startupLogo.investor_visibility_consent &&
                    ["ANGEL_X_CURATED", "BOTH"].includes(startupLogo.investor_directory_visibility) &&
                    startupLogo.evaluation_status === "PITCHING_SELECTED";
                if (!memberCanView && ["TRACE_NETWORK", "BOTH"].includes(startupLogo.investor_directory_visibility)) {
                    const investor = await Investor.findOne({ user: user._id }).select("nda_status");
                    memberCanView ||= investor?.nda_status === "SIGNED" && startupLogo.investor_visibility_consent;
                }
            }
            if (!memberCanView) return res.status(user ? 404 : 401).end();
            res.set({
                "X-Content-Type-Options": "nosniff",
                "Cache-Control": "private, max-age=3600",
            });
            return res.sendFile(filePath);
        }

        const investorPhoto = await Investor.findOne({ profile_photo_url: fileUrl })
            .populate("user", "role account_status")
            .select("user");
        if (investorPhoto) {
            const isOwner = user && sameId(investorPhoto.user?._id, user._id);
            const isAdmin = user?.role === "TRACE ADMIN";
            if (!isOwner && !isAdmin) return res.status(user ? 404 : 401).end();
            res.set({
                "X-Content-Type-Options": "nosniff",
                "Cache-Control": "private, max-age=3600",
            });
            return res.sendFile(filePath);
        }

        const event = await Event.findOne({
            $or: [
                { image_url: fileUrl },
                { photos: fileUrl },
                { materials: { $elemMatch: { url: fileUrl } } },
            ],
        });
        if (event) {
            const isEventImage = event.image_url === fileUrl || (event.photos || []).includes(fileUrl);
            const publicEventImage = event.public_listing && isEventImage;
            // Members can browse event details and photos even when they are not
            // included in the event audience or cohort. Joining and materials
            // continue to use the stricter access check below.
            const approvedMemberCanViewImage = Boolean(
                isEventImage && user && ["TRACE ADMIN", "STARTUP", "INVESTOR"].includes(user.role)
            );
            let memberCanView = Boolean(user && (
                user.role === "TRACE ADMIN" || event.target_audience?.includes(user.role)
            ));
            if (memberCanView && user.role !== "TRACE ADMIN" && event.cohort) {
                const profile = user.role === "STARTUP"
                    ? await Startup.findOne({ user: user._id }).select("cohort")
                    : await Investor.findOne({ user: user._id }).select("cohort");
                memberCanView = String(profile?.cohort) === String(event.cohort);
            }
            if (!publicEventImage && !approvedMemberCanViewImage && !memberCanView) {
                return res.status(user ? 404 : 401).end();
            }
            res.set({
                "X-Content-Type-Options": "nosniff",
                "Cache-Control": publicEventImage ? "public, max-age=86400" : "private, max-age=3600",
            });
            return res.sendFile(filePath);
        }

        const inquiry = await Inquiry.findOne({ attachment_url: fileUrl }).select("user attachment_name");
        if (inquiry) {
            if (!user || (user.role !== "TRACE ADMIN" && !sameId(inquiry.user, user._id))) {
                return res.status(user ? 404 : 401).end();
            }
            return res.download(filePath, inquiry.attachment_name || filename);
        }

        return res.status(404).end();
    } catch (error) {
        console.error("Failed to serve uploaded file:", error);
        return res.status(500).end();
    }
};

module.exports = {
    uploadDocument,
    shareDocument,
    getMyDocuments,
    getAllDocuments,
    getDocument,
    signDocument,
    reviewDocument,
    serveUpload,
};
