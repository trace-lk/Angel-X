const jwt = require("jsonwebtoken");
const User = require("../models/User");

const authenticate = async (req, res, next) => {
    try{
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication required",
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = await User.findById(decoded.id).select("token_version account_status role");
        if (
            !user ||
            ["SUSPENDED", "REJECTED"].includes(user.account_status) ||
            (user.token_version || 0) !== decoded.tv
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token",
            });
        }

        req.user = {
            ...decoded,
            id: String(user._id || decoded.id),
            role: user.role || decoded.role,
        };

        next();
    }catch (error){
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token",
        });
    }
};

const authorizeRole = (...roles) => {
    return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({
            success: false,
            message: "You do not have permission to access this resource",
        });
    }

    next();
};
};

const requireApproved = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id).select("account_status");

        if (!user || user.account_status !== "APPROVED") {
            return res.status(403).json({
                success: false,
                message: "Your account is not approved for platform access",
                account_status: user ? user.account_status : undefined,
            });
        }

        next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to verify account status",
        });
    }
};

module.exports = {
    authenticate,
    authorizeRole,
    requireApproved,
};