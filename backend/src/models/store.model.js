import mongoose from "mongoose";

const storeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true, // One store per owner
    },
    address: {
      type: String,
    },
    phone: {
      type: String,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Speeds up getStores' status filter (?status=active/inactive) and is also
// checked on every store_owner request via attachStoreScope's populate.
storeSchema.index({ status: 1 });

// Speeds up getStores' default sort (createdAt: -1) and text search on name.
storeSchema.index({ createdAt: -1 });
storeSchema.index({ name: 'text' });

// Note: `owner` already gets a unique index automatically from
// `unique: true` above — no separate storeSchema.index() call needed for it.

const storeModel = mongoose.model('Store', storeSchema);

export default storeModel