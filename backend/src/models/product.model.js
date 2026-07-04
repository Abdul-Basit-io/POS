import mongoose from 'mongoose';
const { Schema } = mongoose;

const productSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [150, 'Product name cannot exceed 150 characters'],
    },
    image: {
      type: String, // URL or storage path — plug in your upload/Cloudinary flow before saving this
      trim: true,
      default: '',
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    store: {
      type: Schema.Types.ObjectId,
      ref: 'Store',
      required: [true, 'Store reference is required'],
    },
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true, // system-generated, never accepted from the client
    },
    currentStock: {
      type: Number,
      required: [true, 'Current stock is required'],
      min: [0, 'Current stock cannot be negative'],
      default: 0,
    },
    // Threshold used by the Inventory module's low-stock report.
    // A product is "low stock" when currentStock <= minimumStock.
    minimumStock: {
      type: Number,
      min: [0, 'Minimum stock cannot be negative'],
      default: 0,
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Purchase price is required'],
      min: [0, 'Purchase price cannot be negative'],
    },
    salePrice: {
      type: Number,
      required: [true, 'Sale price is required'],
      min: [0, 'Sale price cannot be negative'],
      validate: {
        validator: function (value) {
          // `this` is the document being validated — works for both `.create()`
          // and `doc.save()` flows used by the controller.
          return value >= this.purchasePrice;
        },
        message: 'Sale price must be greater than or equal to purchase price.',
      },
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'inactive'],
        message: 'Status must be either active or inactive',
      },
      default: 'active',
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

// SKU is unique per store (not globally) — same tenancy pattern as Category name
productSchema.index({ store: 1, sku: 1 }, { unique: true });

// Common query patterns
productSchema.index({ store: 1, category: 1 });
productSchema.index({ store: 1, status: 1 });

// Speeds up the Inventory module's low-stock queries
// ($expr: { $lte: ['$currentStock', '$minimumStock'] } scoped by store).
productSchema.index({ store: 1, currentStock: 1 });

// Text index for searching products by name
productSchema.index({ name: 'text' });

export default mongoose.model('Product', productSchema);