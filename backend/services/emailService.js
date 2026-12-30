const nodemailer = require("nodemailer");

const port = Number(process.env.SMTP_PORT || 587);
const hasSmtpConfig = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);

const transporter = hasSmtpConfig
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD,
        },
    })
    : null;

const sendEmail = async ({ to, subject, text, html }) => {
    if (!transporter) {
        throw new Error("SMTP email transport is not configured");
    }
    await transporter.sendMail({
        from: `"TRACE Angel X" <${process.env.SMTP_USER}>`,
        to,
        subject,
        text,
        html,
    });
};

module.exports = {
    sendEmail,
};
