import mongoose from 'mongoose';
import Store from './store.model.js';
import { SALE_PAYMENT_METHODS } from './sale.model.js';

const { Schema } = mongoose;

const settingsSchema = new Schema(
  {
    store: {
      type: Schema.Types.ObjectId,
      ref: 'Store',
      required: [true, 'Store reference is required'],
      unique: true,
    },

    general: {
      storeName: { type: String, trim: true, default: '' },
      logo: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, lowercase: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      address: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: '' },
      postalCode: { type: String, trim: true, default: '' },
    },

    business: {
      currency: { type: String, trim: true, default: 'PKR' },
      currencySymbol: { type: String, trim: true, default: 'Rs' },
      timezone: { type: String, trim: true, default: 'Asia/Karachi' },
      language: { type: String, trim: true, default: 'English' },
      dateFormat: { type: String, trim: true, default: 'DD/MM/YYYY' },
      timeFormat: {
        type: String,
        enum: {
          values: ['12 Hours', '24 Hours'],
          message: 'Time format must be either 12 Hours or 24 Hours',
        },
        default: '12 Hours',
      },
    },

    invoice: {
      invoicePrefix: {
        type: String,
        trim: true,
        maxlength: [10, 'Invoice prefix cannot exceed 10 characters'],
        default: 'INV',
      },
      nextInvoiceNumber: {
        type: Number,
        min: [1, 'Next invoice number must be greater than zero'],
        default: 1,
      },
      receiptHeader: { type: String, trim: true, default: '' },
      receiptFooter: { type: String, trim: true, default: '' },
      showLogoOnReceipt: { type: Boolean, default: true },
      showTaxOnReceipt: { type: Boolean, default: true },
      showDiscountOnReceipt: { type: Boolean, default: true },
    },

    tax: {
      enableTax: { type: Boolean, default: true },
      defaultTaxRate: {
        type: Number,
        min: [0, 'Default tax rate cannot be negative'],
        max: [100, 'Default tax rate cannot exceed 100'],
        default: 0,
      },
    },

    inventory: {
      lowStockAlert: {
        type: Number,
        min: [0, 'Low stock alert cannot be negative'],
        default: 5,
      },
      allowNegativeStock: { type: Boolean, default: false },
    },

    sales: {
      allowWalkInCustomer: { type: Boolean, default: true },
      // Reuses Sale's payment method list so this module never drifts out of
      // sync with what Sale actually accepts (same tenancy-agnostic pattern
      // as importing SALE_PAYMENT_METHODS anywhere else it's needed).
      defaultPaymentMethod: {
        type: String,
        enum: {
          values: SALE_PAYMENT_METHODS,
          message: `Default payment method must be one of: ${SALE_PAYMENT_METHODS.join(', ')}`,
        },
        default: 'cash',
      },
    },

    appearance: {
      theme: {
        type: String,
        enum: {
          values: ['light', 'dark', 'system'],
          message: 'Theme must be light, dark, or system',
        },
        default: 'light',
      },
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// One settings document per store, enforced atomically at the DB level —
// this is what actually guarantees "never create another document", not
// just the application-layer upsert logic below.
settingsSchema.index({ store: 1 }, { unique: true });

const Settings = mongoose.model('Settings', settingsSchema);

/**
 * Idempotently ensures exactly one Settings document exists for a store.
 * Atomic via findOneAndUpdate + $setOnInsert + the unique index on `store`,
 * so this can safely be called from multiple places (the Store creation
 * hook below, and the defensive fallback in settings.service.js) without
 * ever racing into a duplicate-key error.
 */
export const ensureDefaultSettings = async (storeId, userId, session = null) => {
  return Settings.findOneAndUpdate(
    { store: storeId },
    { $setOnInsert: { store: storeId, createdBy: userId, updatedBy: userId } },
    { new: true, upsert: true, setDefaultsOnInsert: true, session }
  );
};

// --------------------------------------------------------------------------
// Auto-provisioning hook — attached from OUTSIDE store.model.js
// --------------------------------------------------------------------------
// Requirement: every new Store must get default settings automatically,
// but store.model.js / store.controller.js are existing modules and must
// not be touched. Mongoose document middleware is checked against the live
// hook queue on the schema (`schema.s.hooks`) at the moment `.save()` runs —
// not a snapshot frozen when `mongoose.model()` first compiled it — so
// registering pre/post 'save' hooks here, after Store already exists, still
// fires for every future store.save() call. The only requirement is that
// this file gets imported somewhere in the app; mounting settings.routes.js
// (which pulls this model in transitively) is enough.
Store.schema.pre('save', function stashIsNew(next) {
  this.$locals.wasNewStore = this.isNew;
  next();
});

Store.schema.post('save', async function createSettingsForNewStore(doc) {
  if (!doc.$locals.wasNewStore) return;

  try {
    // store.controller.js creates the Store inside a transaction
    // (mongoose.startSession()). If that session is still active when this
    // hook fires, reuse it so settings creation commits/aborts together
    // with the Store + owner User creation.
    const session = typeof doc.$session === 'function' ? doc.$session() : null;
    await ensureDefaultSettings(doc._id, doc.createdBy, session);
  } catch (error) {
    // Never let settings provisioning crash store creation. If this fails
    // for any reason, the defensive upsert inside getSettingsByStore()
    // will lazily create the document the first time anyone requests it.
    console.error('Failed to auto-create default settings for store:', doc._id, error);
  }
});

export default Settings;