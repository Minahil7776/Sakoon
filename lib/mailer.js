import nodemailer from "nodemailer";

const HOST = process.env.SMTP_HOST || "192.168.50.49";
const PORT = Number(process.env.SMTP_PORT || 1025);
const FROM = process.env.SMTP_FROM || "Sakoon Admin <no-reply@sakoon.local>";
const APP_URL = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");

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
    text: [
      `Your Sakoon verification code is ${code}.`,
      "",
      "Enter this code to finish creating your account.",
      "This code expires in 10 minutes. If you did not request it, you can ignore this email.",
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
