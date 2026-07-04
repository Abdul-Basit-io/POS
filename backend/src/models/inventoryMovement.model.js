import mongoose from 'mongoose';
const { Schema } = mongoose;

const MOVEMENT_TYPES = ['purchase', 'sale', 'return', 'damage', 'adjustment', 'opening_stock'];

const inventoryMovementSchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product reference is required'],
    },
    store: {
      type: Schema.Types.ObjectId,
      ref: 'Store',
      required: [true, 'Store reference is required'],
    },
    type: {
      type: String,
      enum: {
        values: MOVEMENT_TYPES,
        message: `Type must be one of: ${MOVEMENT_TYPES.join(', ')}`,
      },
      required: [true, 'Movement type is required'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      validate: {
        validator: (value) => value > 0,
        message: 'Quantity must be greater than zero.',
      },
    },
    previousStock: {
      type: Number,
      required: [true, 'previousStock is required'],
      min: [0, 'previousStock cannot be negative'],
    },
    newStock: {
      type: Number,
      required: [true, 'newStock is required'],
      min: [0, 'newStock cannot be negative'],
    },
    // Generic polymorphic pointer so future modules (Purchase Orders, Sales, Returns)
    // can attach themselves to a movement without this schema needing to change.
    reference: {
      model: { type: String, trim: true },
      id: { type: Schema.Types.ObjectId },
      _id: false,
    },
    reason: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'createdBy is required'],
    },
  },
  {
    timestamps: true,
  }
);

// Inventory movements are immutable audit logs — block mutation at the schema level,
// as a second line of defense on top of simply not exposing update/delete routes.
const FORBIDDEN_UPDATE = 'Inventory movements are immutable and cannot be updated.';
const FORBIDDEN_DELETE = 'Inventory movements are immutable and cannot be deleted.';

inventoryMovementSchema.pre(['updateOne', 'updateMany', 'findOneAndUpdate'], function (next) {
  next(new Error(FORBIDDEN_UPDATE));
});

inventoryMovementSchema.pre(['deleteOne', 'deleteMany', 'findOneAndDelete'], function (next) {
  next(new Error(FORBIDDEN_DELETE));
});

inventoryMovementSchema.pre('save', function (next) {
  if (!this.isNew) {
    return next(new Error(FORBIDDEN_UPDATE));
  }
  next();
});

// Individual filters
inventoryMovementSchema.index({ store: 1 });
inventoryMovementSchema.index({ product: 1 });
inventoryMovementSchema.index({ type: 1 });
inventoryMovementSchema.index({ createdAt: -1 });

// Common compound query patterns
inventoryMovementSchema.index({ store: 1, product: 1 });
inventoryMovementSchema.index({ store: 1, type: 1 });

export const INVENTORY_MOVEMENT_TYPES = MOVEMENT_TYPES;
export default mongoose.model('InventoryMovement', inventoryMovementSchema);