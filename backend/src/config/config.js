import dotenv from "dotenv";
dotenv.config();

const requiredEnv = [
  "PORT",
  "JWT_SECRET",
  "MONGO_URI",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
  "EMAIL_FROM",
  "CLIENT_URL",
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    console.error(`${key} is missing in .env`);
    process.exit(1);
  }
}

const config = {
  PORT: process.env.PORT,
  JWT_SECRET: process.env.JWT_SECRET,
  MONGO_URI: process.env.MONGO_URI,

  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: Number(process.env.SMTP_PORT),
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS,
  EMAIL_FROM: process.env.EMAIL_FROM,
  CLIENT_URL: process.env.CLIENT_URL,
};

export default config;