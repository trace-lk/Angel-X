const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const mongoose = require("mongoose");
const connectDB = require("./config/db.js");
const authRoutes = require("./routes/authRoutes");
const { serveUpload } = require("./Controllers/documentController");

dotenv.config();

const app = express();
app.set("trust proxy", 1);

const isVercel = Boolean(process.env.VERCEL);

let dbReady = connectDB().catch((error) => {
    console.error("Initial MongoDB connection failed:", error.message);
    return null;
});

app.use(async (req, res, next) => {
    await dbReady;
    if (mongoose.connection.readyState !== 1) {
        dbReady = connectDB().catch((error) => {
            console.error("MongoDB reconnection failed:", error.message);
            return null;
        });
        await dbReady;
    }
    next();
});

app.use(helmet({ crossOriginResourcePolicy: false }));

const defaultProdOrigins = [
    "https://traceprojects.org.lk",
    "https://www.traceprojects.org.lk",
    "https://angel-x.programs-296.workers.dev",
];
const allowedOrigins = [
    ...new Set([
        ...(process.env.FRONTEND_URI || "")
            .split(",")
            .map((origin) => origin.trim().replace(/\/+$/, ""))
            .filter(Boolean),
        ...defaultProdOrigins,
    ]),
];

const isProduction = process.env.NODE_ENV === "production";
const missingConfig = ["MONGO_URI", "JWT_SECRET"].filter((key) => !process.env[key]?.trim());
if (missingConfig.length && !process.env.VERCEL) {
    throw new Error(`Missing required server configuration: ${missingConfig.join(", ")}`);
}
if (missingConfig.length && process.env.VERCEL) {
    console.error(`Missing required server configuration on Vercel: ${missingConfig.join(", ")}`);
}
if (isProduction && process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters in production");
}

const isLocalhost = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);

app.use(
    cors({
    origin: (origin, callback) => {
            if (!origin) return callback(null, true);

            if (
                allowedOrigins.includes(origin) ||
                (process.env.NODE_ENV !== "production" && isLocalhost(origin))
            ) {
                return callback(null, true);
            }

        return callback(null, false);
        },
    })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many authentication attempts. Please try again later.",
    },
});

const strictAuthLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many attempts. Please wait 15 minutes and try again.",
    },
});

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 400,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requests. Please slow down and try again shortly.",
    },
});

app.use("/api/auth/login", strictAuthLimiter);
app.use("/api/auth/register/startup", strictAuthLimiter);
app.use("/api/auth/register/investor", strictAuthLimiter);
app.use("/api/auth/forgot-password", strictAuthLimiter);
app.use("/api/auth/resend-otp", strictAuthLimiter);
app.use("/api/auth/verify-reset-otp", strictAuthLimiter);
app.use("/api/auth/reset-password", strictAuthLimiter);
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api", apiLimiter);

app.get("/",(req,res)=> {
    res.json({ 
        success: true, message: "TRACE Angel X Backend API is running." 
    });
});

const {
    authenticate,
} = require("./middleware/authMiddleware");

app.get("/api/me", authenticate, (req, res) => {
    res.json({
        success: true,
        data: req.user,
    });
});

app.use("/api/profile", require("./routes/profileRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/startups", require("./routes/startupRoutes"));
app.use("/api/investors", require("./routes/investorRoutes"));
app.use("/api/connections", require("./routes/connectionRoutes"));
app.use("/api/cohorts", require("./routes/cohortRoutes"));
app.use("/api/events", require("./routes/eventRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/inquiries", require("./routes/inquiryRoutes"));
app.use("/api/documents", require("./routes/documentRoutes"));
app.use("/api/investments", require("./routes/investmentRoutes"));
app.use("/api/opportunities", require("./routes/opportunityRoutes"));
app.get("/uploads/:filename", apiLimiter, serveUpload);

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Resource not found",
    });
});

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const status = Number(error.status) >= 400 && Number(error.status) < 500 ? Number(error.status) : 500;
    if (status >= 500) console.error("Unhandled request error:", error.message);
    res.status(status).json({
        success: false,
        message: status < 500 ? error.message : "Internal server error",
    });
});

const startServer = async () => {
    const port = Number(process.env.PORT || 5000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("PORT must be a valid TCP port");
    }
    await dbReady;
    app.listen(port, () => console.log(`Server is running on port ${port}`));
};

if (!isVercel) {
    startServer().catch((error) => {
        console.error("Server startup failed:", error.message);
        process.exitCode = 1;
    });
}

module.exports = app;
