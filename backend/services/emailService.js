const nodemailer = require("nodemailer");

const port = Number(process.env.SMTP_PORT || 587);
const hasSmtpConfig = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);

const createTransporter = (smtpPort) => nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: smtpPort,
    secure: smtpPort === 465,
    family: 4,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
    },
});

const transporter = hasSmtpConfig ? createTransporter(port) : null;

const sendViaHttpsProvider = async ({ to, subject, text, html }) => {
    if (process.env.EMAIL_WEBHOOK_URL) {
        const res = await fetch(process.env.EMAIL_WEBHOOK_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                secret: process.env.EMAIL_WEBHOOK_SECRET || "",
                to,
                subject,
                text,
                html,
            }),
        });
        const bodyText = await res.text().catch(() => "");
        if (!res.ok || bodyText.trim() === "Unauthorized") {
            throw new Error(`Email webhook failed with status ${res.status}`);
        }
        return true;
    }

    if (process.env.RESEND_API_KEY) {
        const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                from: process.env.EMAIL_FROM || `TRACE Angel X <${process.env.SMTP_USER || "onboarding@resend.dev"}>`,
                to: [to],
                subject,
                text,
                html,
            }),
        });
        if (!res.ok) {
            const errText = await res.text().catch(() => "");
            throw new Error(`Resend API failed (${res.status}): ${errText}`);
        }
        return true;
    }

    if (process.env.BREVO_API_KEY) {
        const res = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
                "api-key": process.env.BREVO_API_KEY,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                sender: { name: "TRACE Angel X", email: process.env.SMTP_USER || "programs@trace.lk" },
                to: [{ email: to }],
                subject,
                textContent: text,
                htmlContent: html,
            }),
        });
        if (!res.ok) {
            const errText = await res.text().catch(() => "");
            throw new Error(`Brevo API failed (${res.status}): ${errText}`);
        }
        return true;
    }

    return false;
};

const sendEmail = async ({ to, subject, text, html }) => {
    if (await sendViaHttpsProvider({ to, subject, text, html })) {
        return;
    }
    if (!transporter) {
        throw new Error("SMTP email transport is not configured");
    }
    const mailOptions = {
        from: `"TRACE Angel X" <${process.env.SMTP_USER}>`,
        to,
        subject,
        text,
        html,
    };
    try {
        await transporter.sendMail(mailOptions);
    } catch (error) {
        const isNetworkError = ["ETIMEDOUT", "ECONNREFUSED", "ENETUNREACH", "ESOCKET"].includes(error.code);
        if (isNetworkError && process.env.SMTP_HOST === "smtp.gmail.com") {
            const fallbackPort = port === 465 ? 587 : 465;
            await createTransporter(fallbackPort).sendMail(mailOptions);
            return;
        }
        throw error;
    }
};

const buildEmailLayout = ({ title, bodyHtml, warning }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#5b21b6;padding:24px 28px;color:#ffffff;">
              <h1 style="margin:0;font-size:20px;font-weight:700;letter-spacing:-0.01em;">TRACE Angel X</h1>
              <p style="margin:4px 0 0;font-size:13px;color:#ede9fe;">${title}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              ${bodyHtml}
              ${warning ? `<p style="margin:24px 0 0;padding:12px 14px;background:#fefce8;border:1px solid #fde68a;border-radius:8px;font-size:12px;line-height:1.5;color:#854d0e;">${warning}</p>` : ""}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
              This is an automated security message from TRACE Angel X. Do not share verification codes with anyone.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

const sendPasswordResetOtpEmail = async ({ to, otp }) => {
    const html = buildEmailLayout({
        title: "Password Reset Verification Code",
        bodyHtml: `
          <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Use the 6-digit verification code below to reset your TRACE Angel X password:</p>
          <div style="margin:20px 0;padding:18px;background:#f5f3ff;border:1px solid #ddd6fe;border-radius:12px;text-align:center;">
            <span style="font-size:32px;font-weight:700;letter-spacing:8px;color:#4c1d95;font-family:'Courier New',monospace;">${otp}</span>
          </div>
          <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">This code expires in <strong>5 minutes</strong> and can only be used once.</p>
        `,
        warning: "If you did not request a password reset, you can safely ignore this email. Your password will not be changed.",
    });

    await sendEmail({
        to,
        subject: "TRACE Angel X - Password Reset Verification Code",
        text: `Your TRACE Angel X password reset verification code is: ${otp}. It expires in 5 minutes. If you did not request this, please ignore this email.`,
        html,
    });
};

const sendPasswordChangedEmail = async ({ to }) => {
    const html = buildEmailLayout({
        title: "Password Changed Successfully",
        bodyHtml: `
          <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">Your TRACE Angel X account password was just changed.</p>
          <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">All previous active sessions have been signed out for your security.</p>
        `,
        warning: "If you did not make this change, please contact TRACE support immediately.",
    });

    await sendEmail({
        to,
        subject: "TRACE Angel X - Your Password Was Changed",
        text: "Your TRACE Angel X password was just changed and all previous sessions were signed out. If you did not make this change, contact TRACE support immediately.",
        html,
    });
};

module.exports = {
    sendEmail,
    sendPasswordResetOtpEmail,
    sendPasswordChangedEmail,
};
