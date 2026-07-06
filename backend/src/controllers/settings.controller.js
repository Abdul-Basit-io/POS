import mongoose from 'mongoose';
import * as settingsService from '../services/settings.service.js';

/**
 * Resolves the effective store scope for the current request.
 * - admin: may operate on any store, supplied via ?store= (or body.store)
 * - store_owner: always locked to their own store. If they explicitly pass a
 *   `store` that isn't theirs, that's a deliberate cross-tenant access
 *   attempt — reject with 403 rather than silently overriding it.
 */
const resolveStoreScope = (req) => {
  const requestedStore = req.query.store || req.body?.store;

  if (requestedStore && !mongoose.Types.ObjectId.isValid(requestedStore)) {
    const error = new Error('Invalid store id.');
    error.statusCode = 400;
    throw error;
  }

  if (req.user.role === 'admin') {
    return requestedStore || null;
  }

  if (requestedStore && requestedStore.toString() !== req.user.store.toString()) {
    const error = new Error("You are not authorized to access another store's settings.");
    error.statusCode = 403;
    throw error;
  }

  return req.user.store;
};

// @desc    Get the current store's settings (auto-provisioned if missing)
// @route   GET /settings
// @access  admin, store_owner (own store only)
export const getSettings = async (req, res) => {
  try {
    const storeId = resolveStoreScope(req);
    if (!storeId) {
      return res.status(400).json({
        message: 'Store is required. Admin must specify a store to fetch settings for.',
      });
    }

    const settings = await settingsService.getSettingsByStore(storeId, req.user.userId);

    return res.status(200).json({
      message: 'Settings fetched successfully.',
      settings,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('getSettings error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching settings.' });
  }
};

// @desc    Update the current store's settings (partial update)
// @route   PATCH /settings
// @access  admin, store_owner (own store only)
// Note: req.body is already validated + whitelisted by updateSettingsSchema
// (Zod) before this runs — store/createdBy/unknown fields never reach here.
export const updateSettings = async (req, res) => {
  try {
    const storeId = resolveStoreScope(req);
    if (!storeId) {
      return res.status(400).json({
        message: 'Store is required. Admin must specify a store to update settings for.',
      });
    }

    const settings = await settingsService.updateSettingsByStore(storeId, req.body, req.user.userId);

    return res.status(200).json({
      message: 'Settings updated successfully.',
      settings,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('updateSettings error:', error);
    return res.status(500).json({ message: 'Something went wrong while updating settings.' });
  }
};

// @desc    Reset the current store's settings to their default values
// @route   POST /settings/reset
// @access  admin, store_owner (own store only)
export const resetSettings = async (req, res) => {
  try {
    const storeId = resolveStoreScope(req);
    if (!storeId) {
      return res.status(400).json({
        message: 'Store is required. Admin must specify a store to reset settings for.',
      });
    }

    const settings = await settingsService.resetSettingsByStore(storeId, req.user.userId);

    return res.status(200).json({
      message: 'Settings reset to default successfully.',
      settings,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('resetSettings error:', error);
    return res.status(500).json({ message: 'Something went wrong while resetting settings.' });
  }
};