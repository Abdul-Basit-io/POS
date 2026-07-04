import Sale from '../models/sale.model.js';
import Product from '../models/product.model.js';
import Store from '../models/store.model.js';
import userModel from '../models/user.model.js';
import { createNotification } from '../services/notification.service.js';

// --------------------------------------------------------------------------
// SALE COMPLETED — notify the store owner
// --------------------------------------------------------------------------
Sale.schema.post('save', async function notifySaleCompleted(doc) {
  if (!this.isNew || doc.status !== 'completed') return;

  try {
    const store = await Store.findById(doc.store).select('owner name');
    if (!store) return;

    await createNotification({
      title: 'Sale completed',
      message: `Invoice ${doc.invoiceNumber} was completed for a total of ${doc.grandTotal}.`,
      type: 'SALE',
      recipient: store.owner,
      store: doc.store,
      metadata: { saleId: doc._id, customerId: doc.customer || null },
    });
  } catch (error) {
    // A notification failure must never roll back or crash a completed sale.
    console.error('Failed to create SALE notification:', error);
  }
});

// --------------------------------------------------------------------------
// INVENTORY UPDATED — LOW_STOCK / OUT_OF_STOCK, notify the store owner
// --------------------------------------------------------------------------
// Shared logic for checking stock thresholds and creating notifications.
// Called by both .save() and findOneAndUpdate/updateOne hooks to ensure
// notifications fire regardless of how Product.currentStock is updated.
const checkStockThresholdAndNotify = async (doc) => {
  if (!doc) return;

  try {
    let type = null;
    let title = null;
    let message = null;

    if (doc.currentStock === 0) {
      type = 'OUT_OF_STOCK';
      title = 'Product out of stock';
      message = `${doc.name} (SKU: ${doc.sku}) is now out of stock.`;
    } else if (doc.currentStock <= doc.minimumStock) {
      type = 'LOW_STOCK';
      title = 'Low stock alert';
      message = `${doc.name} (SKU: ${doc.sku}) has ${doc.currentStock} units left, at or below the minimum of ${doc.minimumStock}.`;
    }

    if (!type) return;

    const store = await Store.findById(doc.store).select('owner');
    if (!store) return;

    await createNotification({
      title,
      message,
      type,
      recipient: store.owner,
      store: doc.store,
      metadata: { productId: doc._id },
    });
  } catch (error) {
    console.error('Failed to create inventory notification:', error);
  }
};

// Hook for .save() — fires when product.currentStock is modified and saved
Product.schema.post('save', async function notifyStockThresholdOnSave(doc) {
  if (!this.isModified('currentStock')) return;
  await checkStockThresholdAndNotify(doc);
});

// Hook for findOneAndUpdate/updateOne — fires when currentStock is updated
// via query methods. This ensures notifications work regardless of update method.
Product.schema.post(['findOneAndUpdate', 'updateOne'], async function notifyStockThresholdOnUpdate(doc) {
  // For these hooks, we need to check if currentStock was in the update
  const update = this.getUpdate() || {};
  const currentStockUpdated = 
    update.currentStock !== undefined || 
    (update.$set && update.$set.currentStock !== undefined);
  
  if (!currentStockUpdated) return;
  await checkStockThresholdAndNotify(doc);
});

// --------------------------------------------------------------------------
// STORE CREATED — notify every Admin
// --------------------------------------------------------------------------
Store.schema.pre('save', function stashIsNewForNotification(next) {
  // Namespaced separately from settings.model.js's own $locals.wasNewStore
  // flag so the two hook files never clobber each other's state.
  this.$locals.wasNewStoreForNotification = this.isNew;
  next();
});

Store.schema.post('save', async function notifyStoreCreated(doc) {
  if (!doc.$locals.wasNewStoreForNotification) return;

  try {
    const admins = await userModel.find({ role: 'admin' }).select('_id');

    await Promise.all(
      admins.map((admin) =>
        createNotification({
          title: 'New store created',
          message: `Store "${doc.name}" was created.`,
          type: 'STORE',
          recipient: admin._id,
          store: doc._id,
          metadata: { storeId: doc._id },
        })
      )
    );
  } catch (error) {
    console.error('Failed to create STORE (created) notification:', error);
  }
});

// --------------------------------------------------------------------------
// STORE ACTIVATED / DEACTIVATED — notify the store owner
// --------------------------------------------------------------------------
// updateStoreStatus() in store.controller.js calls
// storeModel.findByIdAndUpdate(id, { status }, { new: true, runValidators: true })
// — `{ new: true }` is exactly what makes `doc` below the POST-update document.
Store.schema.post('findOneAndUpdate', async function notifyStoreStatusChange(doc) {
  if (!doc) return;

  const update = this.getUpdate() || {};
  const newStatus = update.status ?? update.$set?.status;

  if (!newStatus) return;

  try {
    await createNotification({
      title: newStatus === 'active' ? 'Store activated' : 'Store deactivated',
      message: `Store "${doc.name}" was ${newStatus === 'active' ? 'activated' : 'deactivated'}.`,
      type: 'STORE',
      recipient: doc.owner,
      store: doc._id,
      metadata: { storeId: doc._id, status: newStatus },
    });
  } catch (error) {
    console.error('Failed to create STORE (status change) notification:', error);
  }
});