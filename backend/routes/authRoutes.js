const express = require("express");
const { body } = require("express-validator");

const upload = require("../middleware/upload");
const { authenticate } = require("../middleware/authMiddleware");

const{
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
} = require("../Controllers/authController");

const router = express.Router();

const registrationValidation =[
    body("email")
    .isEmail()
    .withMessage("A valid email is required"),

    body("password")
    .isLength({ min: 8 })
    .withMessage("Password must contain at least 8 characters"),
];

const startupDocuments = upload.fields([
    { name: "startup_logo", maxCount: 1 },
    { name: "pitch_deck", maxCount: 1 },
    { name: "pitch_video", maxCount: 1 },
    { name: "product_demo", maxCount: 1 },
    { name: "business_plan", maxCount: 1 },
    { name: "other_documents", maxCount: 5 },
]);

router.post("/register/startup", startupDocuments, registrationValidation, registerStartup
);

router.post("/register/investor", registrationValidation, registerInvestor
);

router.post("/login",
    [
        body("email")
        .isEmail()
        .withMessage("A valid email is required")
        .normalizeEmail(),

        body("password")
        .notEmpty()
        .withMessage("Password is required"),
    ],
    login
);

router.post("/forgot-password", [body("email").isEmail().withMessage("A valid email is required").normalizeEmail()], forgotPassword);
router.post("/resend-otp", [body("email").isEmail().withMessage("A valid email is required").normalizeEmail()], resendResetOtp);
router.post("/verify-reset-otp", [
    body("email").isEmail().withMessage("A valid email is required").normalizeEmail(),
    body("otp").isString().trim().matches(/^\d{6}$/).withMessage("Enter the 6-digit verification code"),
], verifyResetOtp);
router.post("/reset-password", [
    body("email").optional().isEmail().withMessage("A valid email is required").normalizeEmail(),
    body("token").isString().trim().notEmpty().withMessage("A valid reset token is required"),
    body("password").isLength({ min: 8 }).withMessage("Password must contain at least 8 characters"),
], resetPassword);
router.put("/change-password", authenticate, changePassword);
router.get("/application", authenticate, getMyApplication);
router.put("/application", authenticate, replyToApplication);

module.exports = router;