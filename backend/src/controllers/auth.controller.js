import crypto from "crypto";
import userModel from "../models/user.model.js";
import sessionModel from "../models/session.model.js";
import jwt from "jsonwebtoken";
import config from "../config/config.js";
import bcrypt from "bcryptjs";

const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const ACCESS_TOKEN_TTL = "15m";
const REFRESH_TOKEN_TTL = "7d";
const JWT_ALGORITHMS = ["HS256"];

// There is no self-service registration in this app — the admin is seeded
// directly in the DB, and every store_owner is created via
// store.controller.js's createStore (admin creates the store + owner
// together, owner gets invited by email). This function replaces the old
// registerUser: it's what runs when the owner clicks the emailed link and
// submits their new password.
export const setPassword = async (req, res) => {
  const { token, password } = req.body;

  try {
    if (!token || !password) {
      return res.status(400).json({ message: "Token and password are required" });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const user = await userModel
      .findOne({
        setPasswordTokenHash: tokenHash,
        setPasswordTokenExpiresAt: { $gt: new Date() },
      })
      .select("+setPasswordTokenHash +setPasswordTokenExpiresAt");

    if (!user) {
      return res.status(400).json({ message: "This invite link is invalid or has expired" });
    }

    user.password = password; // hashed by the pre-save hook on User
    user.isPasswordSet = true;
    user.status = "active";
    user.setPasswordTokenHash = undefined;
    user.setPasswordTokenExpiresAt = undefined;
    await user.save();

    // Frontend redirects to /login after this succeeds — this endpoint
    // intentionally does not log the user in or issue tokens.
    return res.status(200).json({ message: "Password set successfully" });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

// login the user
export const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await userModel.findOne({ email }).select("+password");

    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    if (user.status === "invited" || !user.isPasswordSet) {
      return res.status(403).json({
        message: "Please set your password using the invite link sent to your email before logging in",
      });
    }

    if (user.status === "disabled") {
      return res.status(403).json({ message: "This account has been disabled" });
    }

    if (!(await user.comparePassword(password))) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // Session creation now happens ONLY after the password has been verified.
    // Previously a Session row (with a throwaway "placeholder" hash) was
    // created before this point, meaning every failed login attempt after
    // the password check still left an orphaned, unusable session document
    // behind. Moving it here means a session is only ever created on an
    // attempt that actually succeeds.
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

    const session = await sessionModel.create({
      user: user._id,
      ip: req.ip,
      refreshTokenHash: "placeholder", // replaced below once the token is signed with this session's _id
      userAgent: req.headers["user-agent"],
      expiresAt,
    });

    const refreshToken = jwt.sign(
      { userId: user._id, sessionId: session._id },
      config.JWT_SECRET,
      { expiresIn: REFRESH_TOKEN_TTL },
    );

    session.refreshTokenHash = await bcrypt.hash(refreshToken, 12);
    await session.save();

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: REFRESH_TOKEN_TTL_MS,
    });

    const accessToken = jwt.sign(
      { userId: user._id, sessionId: session._id, role: user.role },
      config.JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_TTL },
    );

    user.lastLoginAt = new Date();
    await user.save();

    const userResponse = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      store: user.store,
      status: user.status,
      accessToken,
    };

    return res.status(200).json({
      message: "Login successful",
      user: userResponse,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

// refresh the access token
export const refreshAccessToken = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;

  try {
    if (!refreshToken) {
      return res.status(401).json({ message: "Refresh token is missing" });
    }

    const decoded = jwt.verify(refreshToken, config.JWT_SECRET, { algorithms: JWT_ALGORITHMS });
    const session = await sessionModel.findById(decoded.sessionId);

    // revokedAt is null while active — there is no boolean `revoked` field.
    // expiresAt is also checked directly rather than relying solely on the
    // TTL index, since Mongo's TTL monitor sweeps on an interval, not instantly.
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      return res.status(401).json({ message: "Invalid session" });
    }

    const isRefreshTokenValid = await bcrypt.compare(refreshToken, session.refreshTokenHash);

    if (!isRefreshTokenValid) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    const user = await userModel.findById(decoded.userId).select("role status");

    if (!user || user.status === "disabled") {
      return res.status(401).json({ message: "Invalid session" });
    }

    const accessToken = jwt.sign(
      { userId: decoded.userId, sessionId: session._id, role: user.role },
      config.JWT_SECRET,
      { expiresIn: ACCESS_TOKEN_TTL },
    );

    const newRefreshToken = jwt.sign(
      { userId: decoded.userId, sessionId: session._id },
      config.JWT_SECRET,
      { expiresIn: REFRESH_TOKEN_TTL },
    );

    session.refreshTokenHash = await bcrypt.hash(newRefreshToken, 12);
    // Extend on rotation — otherwise expiresAt stays frozen at first login
    // and the TTL index would purge the session under an otherwise-active user.
    session.expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
    await session.save();

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: REFRESH_TOKEN_TTL_MS,
    });

    return res.status(200).json({
      message: "Token refreshed successfully",
      accessToken,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

// get the logged-in user's information
export async function getMe(req, res) {
  try {
    const user = await userModel.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ message: "User found", user });
  } catch (error) {
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
}

// get all sessions for the logged-in user
export async function getUserSessions(req, res) {
  try {
    // Field leak fix: sessionModel has no `select: false` on refreshTokenHash,
    // so `.find()` used to return the bcrypt hash of every active refresh
    // token straight to the client. Only expose what the "your active
    // devices" UI actually needs.
    const sessions = await sessionModel
      .find({ user: req.user.userId, revokedAt: null })
      .select("userAgent ip createdAt expiresAt")
      .sort({ createdAt: -1 });
    res.status(200).json({ message: "User sessions retrieved successfully", sessions });
  } catch (error) {
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
}

export async function logout(req, res) {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token not found" });
    }

    const decoded = jwt.verify(refreshToken, config.JWT_SECRET, { algorithms: JWT_ALGORITHMS });
    const session = await sessionModel.findById(decoded.sessionId);

    if (session) {
      session.revokedAt = new Date();
      await session.save();
    }

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });

    res.status(200).json({ message: "Logout successful" });
  } catch (error) {
    res.status(500).json({ message: "Internal server error", error: error.message });
  }
}