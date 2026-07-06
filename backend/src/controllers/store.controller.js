import mongoose from "mongoose";
import userModel from "../models/user.model.js";
import storeModel from "../models/store.model.js";
import { sendInviteEmail } from "../utils/sendInviteEmail.js";



// Admin creates a store and, in the same action, creates the store_owner
// account (status: "invited", no password yet) and emails them a
// set-password link. The route for this should be protected by
// `authenticate` + `checkRole(["admin"])` middleware — this controller does
// not re-check role itself, matching the existing pattern where the backend
// enforces authorization at the route/middleware layer, not inline per-controller.
//
// NOTE: this uses a MongoDB transaction (mongoose.startSession) to keep the
// Store and User creation atomic — if either fails, neither is persisted.
// Transactions require MongoDB to be running as a replica set (this is the
// default on Atlas; a bare standalone `mongod` does not support them). If
// you're on a standalone instance locally, flag this and we can drop the
// transaction and accept the small risk of a partial write instead.
export const createStore = async (req, res) => {
  const { storeName, ownerName, ownerEmail, address, phone } = req.body;

  const dbSession = await mongoose.startSession();
  dbSession.startTransaction();

  try {
    const existingUser = await userModel
      .findOne({ email: ownerEmail })
      .session(dbSession);

    if (existingUser) {
      await dbSession.abortTransaction();
      return res.status(409).json({ message: "A user with this email already exists" });
    }

    // Pre-generate both IDs so Store.owner and User.store can point at each
    // other from the very first save — this avoids the chicken-and-egg
    // problem where User's schema validator requires `store` to be set
    // whenever role is "store_owner", but Store also requires `owner` to
    // already exist.
    const ownerId = new mongoose.Types.ObjectId();
    const storeId = new mongoose.Types.ObjectId();

    const owner = new userModel({
      _id: ownerId,
      name: ownerName,
      email: ownerEmail,
      role: "store_owner",
      store: storeId,
      status: "invited",
      invitedBy: req.user.userId,
    });

    const rawToken = owner.generateSetPasswordToken();

    const store = new storeModel({
      _id: storeId,
      name: storeName,
      owner: ownerId,
      address,
      phone,
      createdBy: req.user.userId,
    });

    await store.save({ session: dbSession });
    await owner.save({ session: dbSession });

    await dbSession.commitTransaction();

    // Sent AFTER the transaction commits, and now in its OWN try/catch.
    // The store and owner are already durably persisted at this point — an
    // email failure (bad SMTP creds, provider downtime) must never surface
    // as a 500, because that previously implied "the store wasn't created"
    // when it actually was, leaving an unusable, un-invited owner account
    // with no way for the admin to know something went wrong. We still
    // return 201 with the created records, but flag inviteEmailSent: false
    // so the admin knows to resend the link manually.
    let inviteEmailSent = true;
    try {
      await sendInviteEmail({
        to: owner.email,
        name: owner.name,
        token: rawToken,
      });
    } catch (emailError) {
      inviteEmailSent = false;
      console.error("Failed to send invite email for store:", store._id, emailError);
    }

    return res.status(201).json({
      message: inviteEmailSent
        ? "Store created and invite sent"
        : "Store created, but the invite email failed to send. Please resend it manually.",
      inviteEmailSent,
      store: {
        _id: store._id,
        name: store.name,
        address: store.address,
        phone: store.phone,
        status: store.status,
      },
      owner: {
        _id: owner._id,
        name: owner.name,
        email: owner.email,
        status: owner.status,
      },
    });
  } catch (error) {

    console.error("Original Error:", error);

    if (dbSession.inTransaction()) {
      await dbSession.abortTransaction();
    }

    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });

  } finally {
    await dbSession.endSession();
  }
};


// Admin manually resends (or re-sends after the original failed/expired).
// Regenerates the token — the old one is invalidated the moment a new one
// is generated, since generateSetPasswordToken() overwrites the hash field.
export const resendStoreInvite = async (req, res) => {
  try {
    const store = await storeModel.findById(req.params.id).populate("owner");

    if (!store) {
      return res.status(404).json({ message: "Store not found" });
    }

    const owner = store.owner;

    if (!owner) {
      return res.status(404).json({ message: "Store owner not found" });
    }

    if (owner.status !== "invited") {
      return res.status(400).json({
        message: "This owner has already set their password. Nothing to resend.",
      });
    }

    const rawToken = owner.generateSetPasswordToken();
    await owner.save();

    await sendInviteEmail({
      to: owner.email,
      name: owner.name,
      token: rawToken,
    });

    return res.status(200).json({ message: "Invite email resent successfully" });
  } catch (error) {
    console.error("resendStoreInvite error:", error);
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

// Public — owner requests a fresh invite link themselves if theirs expired.
// Always returns the same generic message regardless of outcome, so this
// endpoint can't be used to probe which emails exist in the system.
export const resendInvite = async (req, res) => {
  const { email } = req.body;
  const genericMessage = "If an invite is pending for this email, a new link has been sent.";

  try {
    const user = await userModel.findOne({ email });

    if (user && user.status === "invited") {
      const rawToken = user.generateSetPasswordToken();
      await user.save();

      try {
        await sendInviteEmail({ to: user.email, name: user.name, token: rawToken });
      } catch (emailError) {
        console.error("resendInvite email failed for:", user.email, emailError);
        // Still return the generic success message — don't leak the failure
      }
    }

    return res.status(200).json({ message: genericMessage });
  } catch (error) {
    console.error("resendInvite error:", error);
    return res.status(500).json({ message: "Internal server error", error: error.message });
  }
};

// list all stores (admin only, per route middleware)
// Now paginated — previously this loaded and returned every Store document
// in one response with no limit, which will only get slower and heavier as
// the SaaS grows past a handful of tenants.
export const getStores = async (req, res) => {
  try {
    const { search, status, page = "1", limit = "10", sortBy = "createdAt", sortOrder = "desc" } = req.query;

    const query = {};

    if (search) {
      query.name = { $regex: search, $options: "i" };
    }

    if (status) {
      query.status = status;
    }

    const pageNumber = Math.max(parseInt(page, 10), 1);
    const limitNumber = Math.max(parseInt(limit, 10), 1);
    const skip = (pageNumber - 1) * limitNumber;

    const sortDirection = sortOrder === "asc" ? 1 : -1;
    const sort = { [sortBy]: sortDirection };

    const [stores, totalStores] = await Promise.all([
      storeModel
        .find(query)
        .populate("owner", "name email status lastLoginAt")
        .sort(sort)
        .skip(skip)
        .limit(limitNumber),
      storeModel.countDocuments(query),
    ]);

    return res.status(200).json({
      message: "Stores retrieved successfully",
      stores,
      totalStores,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalStores / limitNumber) || 1,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

// get a single store by id (admin only, per route middleware)
export const getStoreById = async (req, res) => {
  try {
    const store = await storeModel
      .findById(req.params.id)
      .populate("owner", "name email status lastLoginAt");

    if (!store) {
      return res.status(404).json({ message: "Store not found" });
    }

    return res.status(200).json({ message: "Store found", store });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

// toggle a store's active/inactive status (admin only, per route middleware)
export const updateStoreStatus = async (req, res) => {
  const { status } = req.body;

  if (!["active", "inactive"].includes(status)) {
    return res.status(400).json({ message: "Status must be 'active' or 'inactive'" });
  }

  try {
    const store = await storeModel.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true },
    );

    if (!store) {
      return res.status(404).json({ message: "Store not found" });
    }

    return res.status(200).json({ message: "Store status updated", store });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};