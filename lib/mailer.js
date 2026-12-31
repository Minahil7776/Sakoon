import nodemailer from "nodemailer";

const HOST = process.env.SMTP_HOST || "192.168.50.49";
const PORT = Number(process.env.SMTP_PORT || 1025);
const FROM = process.env.SMTP_FROM || "Sakoon Admin <no-reply@sakoon.local>";
const APP_URL = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function emailHtml({ preheader, title, intro, code, details, action, notice }) {
  const paragraphs = intro.map((paragraph) =>
    `<p style="margin:0 0 16px;color:#475653;font:16px/1.6 Arial,sans-serif;">${escapeHtml(paragraph)}</p>`
  ).join("");
  const detailRows = (details ?? []).map(([label, value]) =>
    `<tr>
      <td style="padding:10px 12px;border-bottom:1px solid #e5eeeb;color:#65736f;font:14px/1.5 Arial,sans-serif;">${escapeHtml(label)}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #e5eeeb;color:#183b37;font:600 14px/1.5 Arial,sans-serif;word-break:break-word;">${escapeHtml(value)}</td>
    </tr>`
  ).join("");
  const codeBlock = code
  ? `<table role="presentation" width="100%" cellspacing="0"
      cellpadding="0" style="margin:24px 0;">
      <tr>
        <td align="center"
          style="padding:24px;background:#eef6f4;
          border:1px solid #d5e7e2;border-radius:10px;">

          <div style="margin-bottom:12px;color:#65736f;
            font:13px Arial,sans-serif;">
            Your verification code
          </div>

          <div style="color:#12302e;
            font:700 32px Arial,sans-serif;
            letter-spacing:8px;padding:12px 0;">
            ${escapeHtml(code)}
          </div>

          <div style="margin-top:12px;color:#65736f;
            font:12px Arial,sans-serif;">
            Select and copy this code to continue.
          </div>

        </td>
      </tr>
    </table>`
  : "";
  const detailBlock = detailRows
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;border:1px solid #e5eeeb;border-radius:10px;">${detailRows}</table>`
    : "";
  const actionBlock = action
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
        <tr><td align="center" bgcolor="#1f7a73" style="border-radius:8px;">
          <a href="${escapeHtml(action.url)}" style="display:inline-block;padding:13px 22px;color:#ffffff;font:600 15px/1.2 Arial,sans-serif;text-decoration:none;">${escapeHtml(action.label)}</a>
        </td></tr>
      </table>
      <p style="margin:0 0 18px;color:#65736f;font:13px/1.6 Arial,sans-serif;">If the button doesn’t work, copy and paste this link into your browser:<br>
        <a href="${escapeHtml(action.url)}" style="color:#1f7a73;word-break:break-all;">${escapeHtml(action.url)}</a>
      </p>`
    : "";

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f3f7f6;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f3f7f6">
      <tr><td align="center" style="padding:32px 16px;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;">
          <tr><td style="padding:26px 32px;background:#12302e;border-radius:14px 14px 0 0;">
            <div style="color:#ffffff;font:700 25px/1.2 Arial,sans-serif;letter-spacing:.3px;">Sakoon</div>
            <div style="margin-top:7px;color:#c9e2dd;font:14px/1.4 Arial,sans-serif;">A calmer way to find support</div>
          </td></tr>
          <tr><td height="4" bgcolor="#1f7a73" style="height:4px;line-height:4px;font-size:0;">&nbsp;</td></tr>
          <tr><td style="padding:32px;background:#ffffff;">
            <h1 style="margin:0 0 18px;color:#12302e;font:700 25px/1.3 Arial,sans-serif;">${escapeHtml(title)}</h1>
            ${paragraphs}
            ${codeBlock}
            ${detailBlock}
            ${actionBlock}
            <p style="margin:0;color:#475653;font:14px/1.6 Arial,sans-serif;">${escapeHtml(notice)}</p>
          </td></tr>
          <tr><td style="padding:20px 28px;background:#eef6f4;border-radius:0 0 14px 14px;text-align:center;">
            <p style="margin:0;color:#65736f;font:12px/1.6 Arial,sans-serif;">This is an automated message from Sakoon. Please don’t reply to this email.</p>
            <p style="margin:6px 0 0;color:#65736f;font:12px/1.6 Arial,sans-serif;">If you didn’t request this, you can safely ignore it.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

function createTransport() {
  if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535)
    throw new Error("SMTP_PORT must be a valid port number.");
  return nodemailer.createTransport({
    host: HOST,
    port: PORT,
    secure: process.env.SMTP_SECURE === "true",
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  });
}

export async function verifyMailTransport() {
  await createTransport().verify();
}

export async function sendRegistrationVerificationEmail(email, code) {
  await createTransport().sendMail({
    from: FROM,
    to: email,
    subject: "Verify your Sakoon email",
    html: emailHtml({
      preheader: "Your verification code is ready.",
      title: "Verify your email address",
      intro: ["Enter this code to finish creating your Sakoon account."],
      code,
      notice: "This code expires in 10 minutes. If you didn’t request it, you can ignore this email.",
    }),
    text: [
      `Your Sakoon verification code is ${code}.`,
      "",
      "Enter this code to finish creating your account.",
      "This code expires in 10 minutes. If you did not request it, you can ignore this email.",
    ].join("\n"),
  });
}

export async function sendPasswordResetEmail(email, token) {
  const resetUrl = `${APP_URL}/reset-password?token=${encodeURIComponent(token)}`;
  await createTransport().sendMail({
    from: FROM,
    to: email,
    subject: "Reset your Sakoon password",
    html: emailHtml({
      preheader: "Use the secure link to reset your Sakoon password.",
      title: "Reset your password",
      intro: ["We received a request to reset your Sakoon password."],
      action: { label: "Set a new password", url: resetUrl },
      notice: "This link expires in 30 minutes and can only be used once. If you didn’t request a reset, you can ignore this email.",
    }),
    text: [
      "We received a request to reset your Sakoon password.",
      "",
      `Set a new password using this link: ${resetUrl}`,
      "",
      "This link expires in 30 minutes and can only be used once. If you did not request a reset, you can ignore this email.",
    ].join("\n"),
  });
}

export async function sendAdminTransferEmail(email, temporaryPassword) {
  const signInUrl = `${APP_URL}/login`;
  const passwordIncluded =
    process.env.NODE_ENV !== "production" && HOST === "192.168.50.49" && PORT === 1025;
  await createTransport().sendMail({
    from: FROM,
    to: email,
    subject: "Your Sakoon administrator account",
    html: emailHtml({
      preheader: "An administrator account transfer is pending.",
      title: "Administrator account handoff",
      intro: [
        "A Sakoon administrator transfer is pending for this email address.",
        "Sign in and set a new password to complete the transfer.",
      ],
      details: [
        ["Email", email],
        ...(passwordIncluded ? [["Temporary password", temporaryPassword]] : []),
      ],
      action: { label: "Sign in to Sakoon", url: signInUrl },
      notice: passwordIncluded
        ? "Set a new password at your first sign-in. Until then, the current administrator remains active."
        : "For security, your temporary password is not included in this email. Get it from the administrator who created your account through a secure channel. Set a new password at first sign-in. Until then, the current administrator remains active.",
    }),
    text: [
      "A Sakoon administrator transfer is pending for this email address.",
      `Sign in at ${signInUrl}.`,
      "",
      `Email: ${email}`,
      ...(passwordIncluded
        ? [`Temporary password: ${temporaryPassword}`]
        : ["For security, your temporary password is not included in this email. Get it from the administrator who created your account through a secure channel."]),
      "Set a new password at your first sign-in to complete the transfer. Until then, the current administrator remains active.",
    ].join("\n"),
  });
  return { passwordIncluded };
}
