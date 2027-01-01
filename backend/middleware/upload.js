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

const ALLOWED_EXTENSION_MIMES = {
    ".pdf": ["application/pdf"],
    ".doc": ["application/msword"],
    ".docx": ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    ".ppt": ["application/vnd.ms-powerpoint"],
    ".pptx": ["application/vnd.openxmlformats-officedocument.presentationml.presentation"],
    ".xls": ["application/vnd.ms-excel"],
    ".xlsx": ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
    ".png": ["image/png"],
    ".jpg": ["image/jpeg", "image/jpg"],
    ".jpeg": ["image/jpeg", "image/jpg"],
    ".webp": ["image/webp"],
    ".gif": ["image/gif"],
    ".avif": ["image/avif"],
    ".mp4": ["video/mp4"],
    ".webm": ["video/webm"],
    ".mov": ["video/quicktime"],
};

const IMAGE_EXTENSION_MIMES = {
    ".png": ["image/png"],
    ".jpg": ["image/jpeg", "image/jpg"],
    ".jpeg": ["image/jpeg", "image/jpg"],
    ".webp": ["image/webp"],
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const unique = `${Date.now()}-${crypto.randomUUID()}`;
        const ext = path.extname(file.originalname).toLowerCase();
        const safeExt = Object.prototype.hasOwnProperty.call(ALLOWED_EXTENSION_MIMES, ext) ? ext : "";
        cb(null, `${unique}${safeExt}`);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 15 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        if (file.fieldname === "startup_logo") {
            if (!IMAGE_EXTENSION_MIMES[extension]?.includes(file.mimetype)) {
                const error = new Error("Startup logo must be a PNG, JPG, JPEG, or WEBP image");
                error.status = 400;
                return cb(error);
            }
            return cb(null, true);
        }
        if (file.fieldname === "profile_photo") {
            if (!IMAGE_EXTENSION_MIMES[extension]?.includes(file.mimetype)) {
                const error = new Error("Angel photo must be a PNG, JPG, JPEG, or WEBP image");
                error.status = 400;
                return cb(error);
            }
            return cb(null, true);
        }
        if (ALLOWED_EXTENSION_MIMES[extension]?.includes(file.mimetype)) {
            return cb(null, true);
        }
        const error = new Error("Unsupported file type or extension");
        error.status = 400;
        cb(error);
    },
});

module.exports = upload;
