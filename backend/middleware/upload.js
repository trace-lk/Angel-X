const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const uploadDir = process.env.VERCEL
    ? path.join(os.tmpdir(), "angelx-uploads")
    : path.join(__dirname, "..", "uploads");

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const unique = `${Date.now()}-${crypto.randomUUID()}`;
        cb(null, `${unique}${path.extname(file.originalname)}`);
    },
});

const allowedTypes = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
    "image/gif",
    "image/avif",
    "video/mp4",
    "video/webm",
    "video/quicktime",
];

const upload = multer({
    storage,
    limits: { fileSize: 15 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.fieldname === "startup_logo") {
            const extension = path.extname(file.originalname).toLowerCase();
            const logoTypes = {
                ".png": ["image/png"],
                ".jpg": ["image/jpeg", "image/jpg"],
                ".jpeg": ["image/jpeg", "image/jpg"],
                ".webp": ["image/webp"],
            };
            if (!logoTypes[extension]?.includes(file.mimetype)) {
                const error = new Error("Startup logo must be a PNG, JPG, JPEG, or WEBP image");
                error.status = 400;
                return cb(error);
            }
        }
        if (file.fieldname === "profile_photo") {
            const extension = path.extname(file.originalname).toLowerCase();
            const photoTypes = {
                ".png": ["image/png"],
                ".jpg": ["image/jpeg", "image/jpg"],
                ".jpeg": ["image/jpeg", "image/jpg"],
                ".webp": ["image/webp"],
            };
            if (!photoTypes[extension]?.includes(file.mimetype)) {
                const error = new Error("Angel photo must be a PNG, JPG, JPEG, or WEBP image");
                error.status = 400;
                return cb(error);
            }
        }
        if (allowedTypes.includes(file.mimetype)) {
            return cb(null, true);
        }
        cb(new Error("Unsupported file type"));
    },
});

module.exports = upload;
