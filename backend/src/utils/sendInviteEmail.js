import nodemailer from "nodemailer";
import config from "../config/config.js";

const transporter = nodemailer.createTransport({
  host: config.SMTP_HOST,
  port: config.SMTP_PORT,
  secure: config.SMTP_PORT === 465,
  auth: {
    user: config.SMTP_USER,
    pass: config.SMTP_PASS,
  },
});

export async function sendInviteEmail({ to, name, token }) {
  try {
    const setPasswordUrl = `${config.CLIENT_URL}/set-password?token=${token}`;

    const info = await transporter.sendMail({
      from: config.EMAIL_FROM,
      to,
      subject: "You've been invited — Set your password",
      html: `
        <h2>Welcome ${name}</h2>

        <p>Your store owner account has been created.</p>

        <p>
            <a href="${setPasswordUrl}">
                Set Password
            </a>
        </p>

        <p>This link expires in 24 hours.</p>
      `,
    });

    console.log("Email Sent:", info.response);
  } catch (error) {
    console.error("EMAIL ERROR");
    console.error(error);
    throw error;
  }
}