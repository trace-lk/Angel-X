const fs = require("fs");
const crypto = require("crypto");
const User = require("../models/User");
const Startup = require("../models/Startup");
const Investor = require("../models/Investor");
const Document = require("../models/Document");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { validationResult } = require("express-validator");
const {
    sendPasswordResetOtpEmail,
    sendPasswordChangedEmail,
} = require("../services/emailService");
const {
    issueOtp,
    verifyOtp,
    consumeResetToken,
} = require("../services/otpService");
const Otp = require("../models/Otp");
const { notifyUsers } = require("../services/notificationService");
const {
    industryDomains,
    investmentDomains,
    investmentStages,
    preferredSectors,
    areasOfExpertise,
    strategicContributions,
    geographicInterests,
    ticketSizes,
} = require("../config/registrationOptions");

const DOCUMENT_FIELD_CATEGORY = {
    pitch_deck: "PITCH_DECK",
    pitch_video: "PITCH_VIDEO",
    product_demo: "PRODUCT_DEMO",
    business_plan: "BUSINESS_PLAN",
    other_documents: "OTHER",
};
const parseBoolean = (value) => {
    const normalized = String(value).trim().toLowerCase();
    if (normalized === "true" || normalized === "yes") return true;
    if (normalized === "false" || normalized === "no") return false;
    return undefined;
};
const parseList = (value) => {
    if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
    if (typeof value !== "string" || !value.trim()) return [];
    try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return parsed.map((item) => String(item).trim()).filter(Boolean);
    } catch {
        // A comma-separated string is also accepted for startup co-founder names.
    }
    return value.split(",").map((item) => item.trim()).filter(Boolean);
};
const cleanupUploadedFiles = (filesObj) => {
    if (!filesObj || typeof filesObj !== "object") return;
    Object.values(filesObj).forEach((files) => {
        if (!Array.isArray(files)) return;
        files.forEach((file) => {
            if (file?.path) {
                fs.promises.unlink(file.path).catch(() => {});
            }
        });
    });
};

const pickAllowedFields = (source, allowedFields) => {
    const picked = {};
    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(source, field) && source[field] !== undefined) {
            picked[field] = source[field];
        }
    }
    return picked;
};

const STARTUP_REGISTER_FIELDS = [
    "startup_name", "founder_name", "founder_designation", "co_founders",
    "registered_business_name", "company_registration_number",
    "official_email", "phone", "website", "linkedin_url", "logo_url", "location",
    "country", "city", "industry", "industry_other", "product_service_name",
    "description", "problem", "solution", "product_service", "estimated_unit_cost",
    "expected_selling_price", "product_status", "business_operating_duration",
    "detailed_business_description", "intellectual_property_status",
    "current_challenges", "future_business_plans", "business_plan_url",
    "supporting_document_urls", "target_market", "business_model", "competitors",
    "current_achievements", "demo_url", "startup_stage", "investment_seeking",
    "investment_amount", "equity_percentage", "equity_negotiable",
    "previous_investment", "funding_stage", "revenue_ytd", "investment_use",
    "funding_requirements", "readiness_category", "investor_visibility_consent",
    "registration_confirmations",
];

const INVESTOR_REGISTER_FIELDS = [
    "full_name", "organization", "designation", "official_email", "phone",
    "linkedin_url", "location", "country", "city", "bio", "investment_experience",
    "has_prior_investment_experience", "investment_domains", "investment_domain_other",
    "preferred_sectors", "preferred_sector_other", "investment_stages", "investment_stage_other",
    "investment_ticket_size", "investment_ticket_size_other", "investment_range_min",
    "investment_range_max", "investment_capacity", "minimum_deal_amount",
    "geographic_interests", "geographic_interest_other", "areas_of_expertise",
    "expertise_other", "strategic_contributions", "strategic_support_other",
    "registration_confirmations",
];

const hasValidHttpUrl = (value) => {
    if (!value) return true;
    try {
        return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
        return false;
    }
};

const generateToken = (user) => {
    return jwt.sign(
        {
            id: user._id,
            role: user.role,
            tv: user.token_version || 0,
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1d",
        }
    );
};

const register = async (req, res) => {
    let registrationSucceeded = false;
    try{
        const errors = validationResult(req);

        if(!errors.isEmpty()){
            const firstError = errors.array()[0]?.msg || "Invalid input";
            return res.status(400).json({
                success: false,
                message: firstError,
                errors: errors.array(),
            });
        }

        const { email, password, role, ...profileData } = req.body;
        const normalizedEmail = String(email || "").trim().toLowerCase();
        if (String(profileData.confirmPassword || "") !== String(password || "")) {
            return res.status(400).json({ success: false, message: "Passwords do not match" });
        }
        for (const field of ["confirmPassword", "user", "cohort", "account_status"]) {
            delete profileData[field];
        }

        if(!["STARTUP","INVESTOR"].includes(role)){
            return res.status(400).json({
                success: false,
                message: "Only Startup and Angel registration is allowed",
            });
        }

        if (role === "INVESTOR") {
            if (!String(profileData.full_name || "").trim() ||
                !String(profileData.country || "").trim()) {
                return res.status(400).json({ success: false, message: "Full name and country are required" });
            }
            const bioWordCount = String(profileData.bio || "").trim().split(/\s+/).filter(Boolean).length;
            if (bioWordCount < 20) {
                return res.status(400).json({ success: false, message: "Short bio must contain at least 20 words" });
            }
            const domains = parseList(profileData.investment_domains);
            const sectors = parseList(profileData.preferred_sectors);
            const stages = parseList(profileData.investment_stages);
            const expertise = parseList(profileData.areas_of_expertise);
            const contributions = parseList(profileData.strategic_contributions);
            const geographies = parseList(profileData.geographic_interests);
            const arraySelections = [
                [domains, investmentDomains, "investment domains"],
                [sectors, preferredSectors, "preferred industries"],
                [stages, investmentStages, "investment stages"],
                [expertise, areasOfExpertise, "areas of expertise"],
                [contributions, strategicContributions, "strategic support"],
                [geographies, geographicInterests, "geographic preferences"],
            ];
            for (const [selections, allowed, label] of arraySelections) {
                if (selections.some((selection) => !allowed.includes(selection))) {
                    return res.status(400).json({ success: false, message: `Invalid selection for ${label}` });
                }
            }
            if (contributions.includes("None – Financial Investment Only") && contributions.length > 1) {
                return res.status(400).json({ success: false, message: "Financial-only support cannot be combined with other options" });
            }
            const customFields = [
                ["investment_domains", "investment_domain_other"],
                ["preferred_sectors", "preferred_sector_other"],
                ["investment_stages", "investment_stage_other"],
                ["areas_of_expertise", "expertise_other"],
                ["strategic_contributions", "strategic_support_other"],
                ["geographic_interests", "geographic_interest_other"],
            ];
            for (const [selectionField, otherField] of customFields) {
                profileData[selectionField] = parseList(profileData[selectionField]);
                if (profileData[selectionField].includes("Other") && !String(profileData[otherField] || "").trim()) {
                    return res.status(400).json({ success: false, message: `Specify the custom value for ${otherField.replace(/_/g, " ")}` });
                }
                if (!profileData[selectionField].includes("Other")) profileData[otherField] = undefined;
            }
            if (!ticketSizes.includes(profileData.investment_ticket_size)) {
                return res.status(400).json({ success: false, message: "Select an average investment ticket size" });
            }
            if (profileData.investment_ticket_size === "Other" && !profileData.investment_ticket_size_other) {
                return res.status(400).json({ success: false, message: "Specify your average investment ticket amount" });
            }
            const priorExperience = parseBoolean(profileData.has_prior_investment_experience);
            if (priorExperience === undefined) {
                return res.status(400).json({ success: false, message: "Select whether you have previous investment experience" });
            }
            profileData.has_prior_investment_experience = priorExperience;
            if (!priorExperience) profileData.investment_experience = undefined;

            const confirmations = profileData.registration_confirmations || {};
            if (confirmations.accuracy !== true || confirmations.terms_privacy !== true || confirmations.nda_acknowledged !== true) {
                return res.status(400).json({ success: false, message: "Confirm accuracy, terms and privacy, and the NDA onboarding acknowledgement" });
            }
            profileData.registration_confirmations = {
                accuracy: true,
                terms_privacy: true,
                nda_acknowledged: true,
            };
            profileData.nda_status = "PENDING";
            profileData.visibility = "PRIVATE";
        } else {
            const requiredFields = [
                ["startup_name", "Startup / Brand Name"],
                ["founder_name", "Lead founder name"],
                ["phone", "Phone number"],
                ["country", "Country"],
                ["industry", "Startup domain"],
                ["product_service_name", "Product / service name"],
                ["description", "One-line elevator pitch"],
                ["problem", "Problem description"],
                ["product_service", "Product / service description"],
                ["startup_stage", "Startup stage"],
                ["readiness_category", "Business readiness"],
            ];
            for (const [field, label] of requiredFields) {
                if (!String(profileData[field] || "").trim()) {
                    return res.status(400).json({ success: false, message: `${label} is required` });
                }
            }
            if (!industryDomains.includes(profileData.industry)) {
                return res.status(400).json({ success: false, message: "Select a valid startup domain" });
            }
            if (profileData.industry === "Other" && !String(profileData.industry_other || "").trim()) {
                return res.status(400).json({ success: false, message: "Specify the other startup domain" });
            }
            if (!["PRODUCT_SERVICE_READY", "BUSINESS_READY", "PRODUCT_LAUNCH_READY", "OPERATING_GROWTH_READY"].includes(profileData.readiness_category)) {
                return res.status(400).json({ success: false, message: "Select a valid business-readiness option" });
            }
            if (!["IDEA", "POC_READY", "MVP_READY", "PRODUCT_READY", "MARKET_READY", "UP_AND_RUNNING", "SCALING"].includes(profileData.startup_stage)) {
                return res.status(400).json({ success: false, message: "Select a valid startup stage" });
            }
            const isProductReady = ["PRODUCT_SERVICE_READY", "PRODUCT_LAUNCH_READY"].includes(profileData.readiness_category);
            if (isProductReady) {
                if (!["IDEA", "POC_READY", "MVP_READY", "PRODUCT_READY", "MARKET_READY"].includes(profileData.startup_stage)) {
                    return res.status(400).json({ success: false, message: "Select a valid product readiness stage" });
                }
            } else {
                if (!["UP_AND_RUNNING", "SCALING"].includes(profileData.startup_stage)) {
                    return res.status(400).json({ success: false, message: "Select a valid operating business stage" });
                }
                if (!String(profileData.business_operating_duration || "").trim()) {
                    return res.status(400).json({ success: false, message: "Select how long the business has been operating" });
                }
            }
            const seekingInvestment = parseBoolean(profileData.investment_seeking);
            if (seekingInvestment === undefined) {
                return res.status(400).json({ success: false, message: "Select whether you are seeking investment" });
            }
            profileData.investment_seeking = seekingInvestment;
            if (seekingInvestment) {
                if (!String(profileData.investment_amount || "").trim() ||
                    !String(profileData.investment_use || "").trim()) {
                    return res.status(400).json({ success: false, message: "Investment amount and intended use of funds are required when seeking investment" });
                }
            } else {
                for (const field of ["investment_amount", "equity_percentage", "investment_use", "funding_requirements"]) {
                    delete profileData[field];
                }
                profileData.equity_negotiable = false;
            }
            const confirmations = {
                accuracy: parseBoolean(profileData.accuracy_confirmed),
                terms_privacy: parseBoolean(profileData.terms_privacy_confirmed),
                application_review_acknowledged: parseBoolean(profileData.application_review_acknowledged),
                nda_acknowledged: parseBoolean(profileData.nda_acknowledged),
            };
            if (Object.values(confirmations).some((confirmed) => confirmed !== true)) {
                return res.status(400).json({ success: false, message: "Confirm the accuracy, terms and privacy, application review, and NDA onboarding acknowledgements" });
            }
            profileData.registration_confirmations = confirmations;
            profileData.nda_status = "PENDING";
            profileData.investor_visibility_consent = parseBoolean(profileData.investor_visibility_consent) === true;
            profileData.official_email = normalizedEmail;
            profileData.location = [profileData.city, profileData.country].filter(Boolean).join(", ");
            profileData.co_founders = parseList(profileData.co_founders);
            profileData.programme_sources = ["ANGEL_X"];
            profileData.investor_directory_visibility = "HIDDEN";
            profileData.evaluation_status = "APPLICATION_RECEIVED";
            profileData.pitch_status = "NOT_SUBMITTED";
            profileData.equity_visibility_approved = false;
            profileData.investment_amount_visibility_approved = false;
            profileData.pitch_visibility_approved = false;
            profileData.industry_other = profileData.industry === "Other"
                ? String(profileData.industry_other).trim()
                : undefined;
            if (isProductReady) {
                delete profileData.revenue_ytd;
                delete profileData.previous_investment;
                delete profileData.business_operating_duration;
                delete profileData.current_achievements;
            } else {
                delete profileData.estimated_unit_cost;
                delete profileData.expected_selling_price;
                delete profileData.product_status;
            }
        }

        const phone = String(profileData.phone || "").trim();
        if (!/^\+[1-9]\d{7,14}$/.test(phone.replace(/[()\s.-]/g, ""))) {
            return res.status(400).json({ success: false, message: "Enter a valid phone number including its country code" });
        }
        profileData.phone = phone;
        if (!String(profileData.country || "").trim()) {
            return res.status(400).json({ success: false, message: "Country is required" });
        }
        const urlFields = role === "INVESTOR" ? ["website"] : ["website", "linkedin_url"];
        for (const field of urlFields) {
            const fieldValue = String(profileData[field] || "").trim();
            if (!fieldValue) {
                delete profileData[field];
                continue;
            }
            if (!hasValidHttpUrl(fieldValue)) {
                return res.status(400).json({ success: false, message: `Enter a valid ${field.replace(/_/g, " ")}` });
            }
        }

        const numericFields = role === "INVESTOR"
            ? ["investment_range_min", "investment_range_max", "investment_capacity", "investment_ticket_size_other"]
            : ["investment_amount", "previous_investment", "revenue_ytd", "equity_percentage", "estimated_unit_cost", "expected_selling_price"];
        for (const field of numericFields) {
            if (profileData[field] === undefined) continue;
            if (String(profileData[field]).trim() === "") {
                delete profileData[field];
                continue;
            }
            const value = Number(profileData[field]);
            const allowsZero = ["equity_percentage", "previous_investment", "revenue_ytd"].includes(field);
            if (!Number.isFinite(value) || value < 0 || (!allowsZero && value === 0) ||
                (field === "equity_percentage" && value > 100)) {
                return res.status(400).json({ success: false, message: `Invalid value for ${field.replace(/_/g, " ")}` });
            }
            profileData[field] = value;
        }
        if (role === "INVESTOR") {
            if (profileData.investment_range_min !== undefined &&
                profileData.investment_range_max !== undefined &&
                profileData.investment_range_max < profileData.investment_range_min) {
                return res.status(400).json({ success: false, message: "Maximum investment amount cannot be lower than the minimum" });
            }
        } else if (profileData.investment_seeking && profileData.investment_amount <= 0) {
            return res.status(400).json({ success: false, message: "Investment amount must be greater than zero" });
        }

        const logoFile = req.files?.startup_logo?.[0];
        if (logoFile) profileData.logo_url = `/uploads/${logoFile.filename}`;
        else delete profileData.logo_url;
        delete profileData.accuracy_confirmed;
        delete profileData.terms_privacy_confirmed;
        delete profileData.application_review_acknowledged;
        delete profileData.nda_acknowledged;

        const exitingUser = await User.findOne({ email: normalizedEmail });

        if(exitingUser){
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists",
            });
        }
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
        email: normalizedEmail,
        password_hash: passwordHash,
        role,
        account_status: "PENDING",
    });

    try {
        let startup;

        if (role === "STARTUP") {
            startup = await Startup.create({
                ...pickAllowedFields(profileData, STARTUP_REGISTER_FIELDS),
                user: user._id,
                nda_status: "PENDING",
                investment_success: undefined,
                programme_sources: ["ANGEL_X"],
                investor_directory_visibility: "HIDDEN",
                evaluation_status: "APPLICATION_RECEIVED",
                pitch_status: "NOT_SUBMITTED",
                equity_visibility_approved: false,
                investment_amount_visibility_approved: false,
                pitch_visibility_approved: false,
            });
        }

        if (role === "INVESTOR") {
            await Investor.create({
                ...pickAllowedFields(profileData, INVESTOR_REGISTER_FIELDS),
                user: user._id,
                visibility: "PRIVATE",
                nda_status: "PENDING",
            });
        }

        if (req.files) {
            const uploads = [];

            Object.entries(req.files).forEach(([field, files]) => {
                if (field === "startup_logo") return;
                const category = DOCUMENT_FIELD_CATEGORY[field] || "OTHER";

                files.forEach((file) => {
                    uploads.push({
                        title: file.originalname,
                        category,
                        file_url: `/uploads/${file.filename}`,
                        file_name: file.originalname,
                        mime_type: file.mimetype,
                        owner: user._id,
                        uploaded_by: user._id,
                        related_startup: startup ? startup._id : undefined,
                        status: "ACTIVE",
                    });
                });
            });

            if (uploads.length > 0) {
                await Document.insertMany(uploads);
            }
        }
    } catch (profileError) {
        await Promise.all([
            User.findByIdAndDelete(user._id),
            Startup.deleteOne({ user: user._id }),
            Investor.deleteOne({ user: user._id }),
        ]);

        return res.status(400).json({
            success: false,
            message: profileError.message || "Registration failed",
            error: profileError.message,
        });
    }

    registrationSucceeded = true;
    res.status(201).json({
        success: true,
        message: "Registration submitted successfully. Your account is awaiting TRACE Approval",
        data: {
            id: user._id,
            user_id: user._id,
            email: user.email,
            role: user.role,
            account_status: user.account_status,
        },
    });
} catch (error) {
        console.error("Registration error:", error);

        res.status(500).json({
            success: false,
            message: error.message || "Registration failed. Please try again.",
        });
    } finally {
        if (!registrationSucceeded) {
            cleanupUploadedFiles(req.files);
        }
    }
};

const registerStartup = async (req, res) => {
    req.body.role = "STARTUP";
    return register(req, res);
};

const registerInvestor = async (req,res) => {
    req.body.role = "INVESTOR";
    return register(req,res);
};

const getMyApplication = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("account_status role application_message application_reply application_replied_at");
        if (!user || !["STARTUP", "INVESTOR"].includes(user.role)) {
            return res.status(404).json({ success: false, message: "Application not found" });
        }
        return res.json({
            success: true,
            data: {
                account_status: user.account_status,
                application_message: user.application_message,
                application_reply: user.application_reply,
                application_replied_at: user.application_replied_at,
            },
        });
    } catch (error) {
        console.error("Failed to retrieve application status:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve application status" });
    }
};

const replyToApplication = async (req, res) => {
    try {
        const message = String(req.body.message || "").trim();
        if (!message || message.length > 4000) {
            return res.status(400).json({ success: false, message: "A reply between 1 and 4000 characters is required" });
        }
        const user = await User.findById(req.user.id);
        if (!user || user.account_status !== "PENDING" || !["STARTUP", "INVESTOR"].includes(user.role)) {
            return res.status(403).json({ success: false, message: "Only pending applications can send a reply" });
        }
        if (!user.application_message) {
            return res.status(409).json({ success: false, message: "TRACE has not requested additional information" });
        }
        user.application_reply = message;
        user.application_replied_at = new Date();
        await user.save();
        const admins = await User.find({ role: "TRACE ADMIN", account_status: "APPROVED" }).distinct("_id");
        await notifyUsers(admins, {
            title: "Applicant Replied",
            message: "A pending applicant responded to a request for additional information.",
            notification_type: "APPLICATION",
            related_id: user._id,
        });
        return res.json({ success: true, message: "Your reply was sent to TRACE", data: { application_reply: user.application_reply } });
    } catch (error) {
        console.error("Failed to submit application reply:", error);
        return res.status(500).json({ success: false, message: "Failed to submit application reply" });
    }
};

const login = async (req,res) => {
    try {
        const errors = validationResult(req);

        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array(),
            });
        }

    const {email,password } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
        return res.status(401).json({
            success: false,
            message: "Invalid email or password",
        });
    }

    const passwordMatch = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!passwordMatch){
        return res.status(401).json({
            success: false,
            message: "Invalid email or password",
        });
    }

    if (["SUSPENDED", "REJECTED"].includes(user.account_status)) {
        return res.status(403).json({
            success: false,
            message: "Your account is not permitted to sign in. Please contact TRACE support.",
        });
    }

    user.last_login = new Date();
    await user.save();

    const token = generateToken(user);

    res.json({
        success: true,
        message: "Login Successful",
        token,
        data: {
            id: user._id,
            user_id: user._id,
            email: user.email,
            role: user.role,
            account_status:user.account_status,
        },
    });
 } catch (error) {
    console.error(error);

    res.status(500).json({
        success: false,
        message: "Login Failed",
    });
}
};

const sendResetOtpForEmail = async (email) => {
    const user = await User.findOne({ email }).select("_id email account_status");
    if (!user || ["REJECTED", "SUSPENDED"].includes(user.account_status)) {
        return { sent: false };
    }

    const issued = await issueOtp({ email, purpose: "PASSWORD_RESET" });
    if (issued.cooldownRemaining) {
        return { cooldownRemaining: issued.cooldownRemaining };
    }
    if (issued.rateLimited) {
        return { rateLimited: true };
    }

    try {
        await sendPasswordResetOtpEmail({ to: user.email, otp: issued.otp });
    } catch (emailError) {
        await Otp.findByIdAndDelete(issued.record._id).catch(() => {});
        console.error("Failed to send password reset OTP email:", emailError.message);
        throw emailError;
    }

    return { sent: true };
};

const forgotPassword = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: errors.array()[0]?.msg || "A valid email is required",
            });
        }
        const email = String(req.body.email || "").trim().toLowerCase();
        const result = await sendResetOtpForEmail(email);

        if (result.cooldownRemaining) {
            return res.status(429).json({
                success: false,
                message: `Please wait ${result.cooldownRemaining} seconds before requesting a new verification code.`,
                cooldownSeconds: result.cooldownRemaining,
            });
        }
        if (result.rateLimited) {
            return res.status(429).json({
                success: false,
                message: "Too many verification code requests. Please try again later.",
            });
        }

        return res.json({
            success: true,
            message: "If an account with that email exists, a 6-digit verification code has been sent.",
        });
    } catch (error) {
        console.error("Forgot password error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to process password reset request",
        });
    }
};

const resendResetOtp = async (req, res) => {
    return forgotPassword(req, res);
};

const verifyResetOtp = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: errors.array()[0]?.msg || "A valid email and 6-digit verification code are required",
            });
        }
        const email = String(req.body.email || "").trim().toLowerCase();
        const otp = String(req.body.otp || "").trim();

        const verification = await verifyOtp({ email, purpose: "PASSWORD_RESET", otp });
        if (!verification.valid) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired verification code",
            });
        }

        return res.json({
            success: true,
            message: "Verification code confirmed",
            resetToken: verification.resetToken,
        });
    } catch (error) {
        console.error("Verify reset OTP error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to verify code",
        });
    }
};

const resetPassword = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: errors.array()[0]?.msg || "A valid reset authorization and password are required",
            });
        }
        const email = String(req.body.email || "").trim().toLowerCase();
        const token = String(req.body.token || "").trim();
        const password = String(req.body.password || "");

        if (!token || !password || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "A valid verification token and a password of at least 8 characters are required",
            });
        }

        let user = null;
        if (email) {
            const consumed = await consumeResetToken({ email, resetToken: token });
            if (consumed) {
                user = await User.findOne({ email });
            }
        } else {
            const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
            user = await User.findOne({
                reset_token: hashedToken,
                reset_token_expires: { $gt: Date.now() },
            });
        }

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "This verification session is invalid or has expired",
            });
        }

        const isSamePassword = await bcrypt.compare(password, user.password_hash);
        if (isSamePassword) {
            return res.status(400).json({
                success: false,
                message: "New password must be different from your current password",
            });
        }

        user.password_hash = await bcrypt.hash(password, 12);
        user.token_version = (user.token_version || 0) + 1;
        user.password_changed_at = new Date();
        user.reset_token = undefined;
        user.reset_token_expires = undefined;
        await user.save();

        await Otp.deleteMany({ email: user.email, purpose: "PASSWORD_RESET" }).catch(() => {});
        sendPasswordChangedEmail({ to: user.email }).catch((err) => {
            console.error("Failed to send password changed email:", err.message);
        });

        res.json({
            success: true,
            message: "Your password has been reset. You can now sign in.",
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to reset password",
        });
    }
};

const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword || newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Current password and a new password of at least 8 characters are required",
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const matches = await bcrypt.compare(currentPassword, user.password_hash);

        if (!matches) {
            return res.status(401).json({ success: false, message: "Current password is incorrect" });
        }

        user.password_hash = await bcrypt.hash(newPassword, 12);
        user.token_version = (user.token_version || 0) + 1;
        await user.save();

        res.json({ success: true, message: "Password updated successfully" });
    } catch (error) {
        console.error(error);

        res.status(500).json({ success: false, message: "Failed to update password" });
    }
};

module.exports = {
    registerStartup,
    registerInvestor,
    login,
    forgotPassword,
    resendResetOtp,
    verifyResetOtp,
    resetPassword,
    changePassword,
    getMyApplication,
    replyToApplication,
};
