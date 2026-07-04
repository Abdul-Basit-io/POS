import User from "../models/user.model.js";

// Runs after `authenticate`. Attaches `req.user.store` for store_owner requests
// by looking it up from the DB, since the access token itself doesn't carry it.
// Admins are left untouched — they specify `store` per-request (body/query)
// when they need to scope an action to a particular store.
export async function attachStoreScope(req, res, next) {
  if (req.user.role !== "store_owner") {
    return next();
  }

  try {
    // Populate the Store document (not just its ObjectId) so we can check
    // its status here. Previously this only fetched the ID, so an owner
    // whose store had been deactivated by an admin (updateStoreStatus)
    // could still create products, ring up sales, adjust inventory, etc. —
    // the deactivation had no real effect for the owner themselves.
    const user = await User.findById(req.user.userId).populate("store", "status");

    if (!user || !user.store) {
      return res.status(403).json({ message: "No store is associated with this account." });
    }

    if (user.store.status === "inactive") {
      return res.status(403).json({
        message: "Your store has been deactivated. Please contact support.",
      });
    }

    // Every downstream controller (category, product, customer, sale,
    // inventory, settings...) compares req.user.store as an ObjectId — e.g.
    // `product.store.toString() !== req.user.store.toString()`. Assign the
    // id back after the status check so nothing else needs to change.
    req.user.store = user.store._id;
    next();
  } catch (error) {
    console.error("attachStoreScope error:", error);
    return res.status(500).json({ message: "Something went wrong while resolving store scope." });
  }
}