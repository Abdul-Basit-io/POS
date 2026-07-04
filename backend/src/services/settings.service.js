import Settings, { ensureDefaultSettings } from '../models/settings.model.js';

// Only these top-level groups are ever mutable through updateSettingsByStore.
// `store`, `createdBy`, `updatedBy` and timestamps are deliberately excluded —
// this is the service-layer half of the "Store Owner cannot change Store ID
// or Created By" business rule (the validation layer is the other half).
const EDITABLE_GROUPS = ['general', 'business', 'invoice', 'tax', 'inventory', 'sales', 'appearance'];

// @desc  Fetch a store's settings, lazily provisioning defaults if this
//        store predates the Settings module or the creation hook missed it.
export const getSettingsByStore = async (storeId, userId) => {
  let settings = await Settings.findOne({ store: storeId });

  if (!settings) {
    settings = await ensureDefaultSettings(storeId, userId);
  }

  return settings;
};

// @desc  Apply a partial update. Only whitelisted groups/keys are touched;
//        everything else on the document is left exactly as-is.
export const updateSettingsByStore = async (storeId, updates, userId) => {
  const settings = await getSettingsByStore(storeId, userId);

  for (const group of EDITABLE_GROUPS) {
    const groupUpdates = updates[group];
    if (!groupUpdates || typeof groupUpdates !== 'object') continue;

    for (const [key, value] of Object.entries(groupUpdates)) {
      if (value !== undefined) {
        settings[group][key] = value;
      }
    }
  }

  settings.updatedBy = userId;
  await settings.save();

  return settings;
};

// @desc  Reset every editable group back to schema defaults. `store`,
//        `createdBy` and timestamps are preserved — a reset changes the
//        *values*, never the document's identity or authorship.
export const resetSettingsByStore = async (storeId, userId) => {
  const settings = await getSettingsByStore(storeId, userId);

  // Build a throwaway, unsaved document purely to read Mongoose's own
  // schema-level defaults, rather than hardcoding a second copy of them here
  // that could drift out of sync with settings.model.js over time.
  const defaults = new Settings({ store: storeId });

  for (const group of EDITABLE_GROUPS) {
    settings[group] = defaults[group];
  }

  settings.updatedBy = userId;
  await settings.save();

  return settings;
};