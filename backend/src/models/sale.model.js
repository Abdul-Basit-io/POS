import mongoose from 'mongoose';
const { Schema } = mongoose;

const PAYMENT_METHODS = ['cash', 'card', 'bank_transfer', 'mobile_wallet', 'mixed'];
const PAYMENT_STATUSES = ['paid', 'partial', 'unpaid'];
const SALE_STATUSES = ['completed', 'cancelled'];

// Each sale item is a frozen snapshot of the product at the moment of sale.
// The Sale must never re-read Product after creation — productName, sku,
// purchasePrice and salePrice are copied in here so historical invoices stay
// accurate even if the product is later renamed, repriced, or deleted.
const saleItemSchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required'],
    },
    productName: {
      type: String,
      required: [true, 'Product name snapshot is required'],
      trim: true,
    },
    sku: {
      type: String,
      required: [true, 'SKU snapshot is required'],
      trim: true,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      validate: {
        validator: (value) => value > 0,
        message: 'Quantity must be greater than zero.',
      },
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Purchase price snapshot is required'],
      min: [0, 'Purchase price cannot be negative'],
    },
    salePrice: {
      type: Number,
      required: [true, 'Sale price snapshot is required'],
      validate: {
        validator: (value) => value > 0,
        message: 'Sale price must be greater than zero.',
      },
    },
    subtotal: {
      type: Number,
      required: true,
      min: [0, 'Subtotal cannot be negative'],
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative'],
    },
    tax: {
      type: Number,
      default: 0,
      min: [0, 'Tax cannot be negative'],
    },
    total: {
      type: Number,
      required: true,
      min: [0, 'Item total cannot be negative'],
    },
  },
  { _id: false }
);

const saleSchema = new Schema(
  {
    invoiceNumber: {
      type: String,
      required: [true, 'Invoice number is required'],
      trim: true,
    },
    store: {
      type: Schema.Types.ObjectId,
      ref: 'Store',
      required: [true, 'Store reference is required'],
    },
    // Optional — walk-in customers are supported. A null customer must never
    // block sale creation.
    customer: {
      type: Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    items: {
      type: [saleItemSchema],
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: 'A sale must contain at least one item.',
      },
    },
    subtotal: {
      type: Number,
      required: true,
      min: [0, 'Subtotal cannot be negative'],
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative'],
    },
    tax: {
      type: Number,
      default: 0,
      min: [0, 'Tax cannot be negative'],
    },
    grandTotal: {
      type: Number,
      required: true,
      min: [0, 'Grand total cannot be negative'],
    },
    paymentMethod: {
      type: String,
      enum: {
        values: PAYMENT_METHODS,
        message: `Payment method must be one of: ${PAYMENT_METHODS.join(', ')}`,
      },
      required: [true, 'Payment method is required'],
    },
    paymentStatus: {
      type: String,
      enum: {
        values: PAYMENT_STATUSES,
        message: `Payment status must be one of: ${PAYMENT_STATUSES.join(', ')}`,
      },
      required: [true, 'Payment status is required'],
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: [0, 'Amount paid cannot be negative'],
    },
    amountDue: {
      type: Number,
      default: 0,
      min: [0, 'Amount due cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: SALE_STATUSES,
        message: `Status must be one of: ${SALE_STATUSES.join(', ')}`,
      },
      default: 'completed',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'createdBy is required'],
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

// Invoice number is unique per store, not globally — same tenancy pattern
// used by Product.sku and Category.name.
saleSchema.index({ store: 1, invoiceNumber: 1 }, { unique: true });
saleSchema.index({ store: 1, createdAt: -1 });
saleSchema.index({ store: 1, paymentStatus: 1 });
saleSchema.index({ store: 1, customer: 1 });

// --------------------------------------------------------------------------
// Invoice number generation
// --------------------------------------------------------------------------
// A dedicated counter collection (rather than counting existing Sale
// documents) is used so invoice numbers are generated atomically via
// findOneAndUpdate + $inc. Counting documents to derive "the next number"
// is a classic race condition under concurrent checkouts on the same store;
// an atomic counter increment is not.
const saleCounterSchema = new Schema({
  store: {
    type: Schema.Types.ObjectId,
    ref: 'Store',
    required: true,
  },
  sequence: {
    type: Number,
    default: 0,
  },
});
saleCounterSchema.index({ store: 1 }, { unique: true });

const SaleCounter = mongoose.model('SaleCounter', saleCounterSchema);

/**
 * Atomically reserves the next invoice number for a store, formatted as
 * INV-000001, INV-000002, etc. Pass the active transaction session so the
 * reservation rolls back together with the rest of the Sale creation if the
 * surrounding transaction aborts.
 */
saleSchema.statics.generateInvoiceNumber = async function generateInvoiceNumber(storeId, session) {
  const counter = await SaleCounter.findOneAndUpdate(
    { store: storeId },
    { $inc: { sequence: 1 } },
    { new: true, upsert: true, session }
  );

  return `INV-${String(counter.sequence).padStart(6, '0')}`;
};

// Sale items become immutable once the invoice is created — products,
// quantities and prices can never change after the fact. Only `notes` and
// `status` (via cancellation) may be updated post-creation. This is enforced
// at the controller layer (updateSaleNotes only ever touches `notes`), but is
// reinforced here as a second line of defense, matching the pattern used by
// InventoryMovement's immutability guard.
const ITEMS_LOCKED_MESSAGE = 'Sale items are immutable after creation and cannot be modified.';

saleSchema.pre('save', function (next) {
  if (!this.isNew && this.isModified('items')) {
    return next(new Error(ITEMS_LOCKED_MESSAGE));
  }
  next();
});

saleSchema.pre(['updateOne', 'findOneAndUpdate', 'updateMany'], function (next) {
  const update = this.getUpdate() || {};
  if (update.items || (update.$set && update.$set.items)) {
    return next(new Error(ITEMS_LOCKED_MESSAGE));
  }
  next();
});

export const SALE_PAYMENT_METHODS = PAYMENT_METHODS;
export const SALE_PAYMENT_STATUSES = PAYMENT_STATUSES;
export const SALE_STATUSES_LIST = SALE_STATUSES;

export default mongoose.model('Sale', saleSchema);