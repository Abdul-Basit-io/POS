import mongoose from 'mongoose';
const { Schema } = mongoose;

const NOTIFICATION_TYPES = ['SALE', 'LOW_STOCK', 'OUT_OF_STOCK', 'STORE', 'SYSTEM'];

const notificationSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters'],
    },
    type: {
      type: String,
      enum: {
        values: NOTIFICATION_TYPES,
        message: `Type must be one of: ${NOTIFICATION_TYPES.join(', ')}`,
      },
      required: [true, 'Notification type is required'],
    },
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recipient is required'],
    },
    store: {
      type: Schema.Types.ObjectId,
      ref: 'Store',
      required: [true, 'Store reference is required'],
    },
    // Free-form payload (saleId, productId, customerId, etc.) — kept as Mixed
    // rather than a rigid sub-schema since each notification `type` carries
    // a different shape of context.
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Primary read pattern: "my unread-first, newest-first feed" (GET /notifications)
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
// Supports GET /notifications/unread-count
notificationSchema.index({ recipient: 1, isRead: 1 });
// Store-wide lookups (not exposed via API today, but matches the store-scoped
// indexing convention used by every other module in this project)
notificationSchema.index({ store: 1, createdAt: -1 });

export const NOTIFICATION_TYPES_LIST = NOTIFICATION_TYPES;
export default mongoose.model('Notification', notificationSchema);