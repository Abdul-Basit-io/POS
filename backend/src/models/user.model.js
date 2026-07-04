import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      select: false,
    },
    role: {
      type: String,
      enum: ["admin", "store_owner"],
      required: true,
    },
    store: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Store",
      validate: {
        validator: function (value) {
          if (this.role === "store_owner") {
            return value != null;
          }
          return true;
        },
        message: "Store is required for store_owner role",
      },
    },
    status: {
      type: String,
      enum: ["invited", "active", "disabled"],
      default: "invited",
    },
    isPasswordSet: {
      type: Boolean,
      default: false,
    },
    setPasswordTokenHash: {
      type: String,
      select: false,
    },
    setPasswordTokenExpiresAt: {
      type: Date,
      select: false,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
  } catch (error) {
    throw error;
  }
});

// Instance method to compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.generateSetPasswordToken = function () {
  const rawToken = crypto.randomBytes(32).toString("hex");

  this.setPasswordTokenHash = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");

  this.setPasswordTokenExpiresAt = new Date(
    Date.now() + 24 * 60 * 60 * 1000 // 24 hours
  );

  return rawToken;
};

// --------------------------------------------------------------------------
// Indexes
// --------------------------------------------------------------------------
// CRITICAL: setPassword() in auth.controller.js queries directly on this
// field on every invite-link click. Without an index this is a full
// collection scan. `sparse: true` because the field is unset for almost
// every user almost all of the time (only invited-but-not-yet-activated
// users ever have it set) — a sparse index skips those documents entirely
// instead of indexing a mass of nulls.
userSchema.index({ setPasswordTokenHash: 1 }, { sparse: true });

// Speeds up admin queries like "list all users for store X"
// (e.g. a future admin-side user-management screen).
userSchema.index({ store: 1 });

// Speeds up queries like "list all disabled/invited users"
// (e.g. admin dashboards, account-cleanup jobs).
userSchema.index({ status: 1 });

const userModel = mongoose.model("User", userSchema);

export default userModel;