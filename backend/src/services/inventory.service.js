import mongoose from 'mongoose';
import Product from '../models/product.model.js';
import InventoryMovement from '../models/inventoryMovement.model.js';

const INCREASING_TYPES = ['purchase', 'return'];
const DECREASING_TYPES = ['sale', 'damage'];

const makeError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

/**
 * Loads the product within the given transaction session and confirms it
 * belongs to the given store. Multi-tenancy is enforced here so every service
 * function gets it for free, rather than relying on each caller to remember.
 */
const loadProductForUpdate = async (productId, storeId, session) => {
  const product = await Product.findOne({ _id: productId, store: storeId }).session(session);

  if (!product) {
    throw makeError('Product not found for this store.', 404);
  }

  return product;
};

/**
 * Shared core: persists the new Product.currentStock and writes the matching
 * InventoryMovement, both inside the same transaction. If either write fails,
 * the whole transaction is aborted so the two can never drift apart.
 */
const applyMovement = async ({
  productId,
  storeId,
  type,
  quantity,
  previousStock,
  newStock,
  reason,
  reference,
  createdBy,
}) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const product = await loadProductForUpdate(productId, storeId, session);

    product.currentStock = newStock;
    await product.save({ session });

    const [movement] = await InventoryMovement.create(
      [
        {
          product: productId,
          store: storeId,
          type,
          quantity,
          previousStock,
          newStock,
          reason,
          reference,
          createdBy,
        },
      ],
      { session }
    );

    await session.commitTransaction();

    return { product, movement };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

/**
 * Increases Product.currentStock (purchase, return).
 */
export const increaseStock = async ({
  productId,
  storeId,
  type,
  quantity,
  reason,
  reference,
  createdBy,
}) => {
  if (!INCREASING_TYPES.includes(type)) {
    throw makeError(`Type must be one of: ${INCREASING_TYPES.join(', ')} for a stock increase.`, 400);
  }
  if (!(quantity > 0)) {
    throw makeError('Quantity must be greater than zero.', 400);
  }

  // previousStock is read outside the transaction purely to fail fast on a
  // missing product before opening a session; the authoritative read/write
  // happens inside applyMovement under the transaction.
  const existing = await Product.findOne({ _id: productId, store: storeId });
  if (!existing) {
    throw makeError('Product not found for this store.', 404);
  }

  const previousStock = existing.currentStock;
  const newStock = previousStock + quantity;

  return applyMovement({
    productId,
    storeId,
    type,
    quantity,
    previousStock,
    newStock,
    reason,
    reference,
    createdBy,
  });
};

/**
 * Decreases Product.currentStock (sale, damage). Rejects if it would go negative.
 */
export const decreaseStock = async ({
  productId,
  storeId,
  type,
  quantity,
  reason,
  reference,
  createdBy,
}) => {
  if (!DECREASING_TYPES.includes(type)) {
    throw makeError(`Type must be one of: ${DECREASING_TYPES.join(', ')} for a stock decrease.`, 400);
  }
  if (!(quantity > 0)) {
    throw makeError('Quantity must be greater than zero.', 400);
  }

  const existing = await Product.findOne({ _id: productId, store: storeId });
  if (!existing) {
    throw makeError('Product not found for this store.', 404);
  }

  const previousStock = existing.currentStock;

  if (quantity > previousStock) {
    throw makeError('Insufficient stock.', 409);
  }

  const newStock = previousStock - quantity;

  return applyMovement({
    productId,
    storeId,
    type,
    quantity,
    previousStock,
    newStock,
    reason,
    reference,
    createdBy,
  });
};

/**
 * Sets Product.currentStock to an explicit absolute value (manual correction —
 * stock count mismatch, write-off, etc.). Always recorded as type "adjustment",
 * regardless of whether the correction goes up or down.
 */
export const adjustStock = async ({ productId, storeId, newStock, reason, reference, createdBy }) => {
  if (newStock === undefined || newStock === null || newStock < 0) {
    throw makeError('newStock must be a non-negative number.', 400);
  }

  const existing = await Product.findOne({ _id: productId, store: storeId });
  if (!existing) {
    throw makeError('Product not found for this store.', 404);
  }

  const previousStock = existing.currentStock;

  if (newStock === previousStock) {
    throw makeError('New stock must be different from the current stock.', 400);
  }

  const quantity = Math.abs(newStock - previousStock);

  return applyMovement({
    productId,
    storeId,
    type: 'adjustment',
    quantity,
    previousStock,
    newStock,
    reason,
    reference,
    createdBy,
  });
};

/**
 * Sets the initial stock for a product. Recorded as type "opening_stock".
 * Intended to be called once per product, typically right after creation.
 */
export const openingStock = async ({ productId, storeId, quantity, reason, reference, createdBy }) => {
  if (!(quantity > 0)) {
    throw makeError('Quantity must be greater than zero.', 400);
  }

  const existing = await Product.findOne({ _id: productId, store: storeId });
  if (!existing) {
    throw makeError('Product not found for this store.', 404);
  }

  const alreadyHasOpeningStock = await InventoryMovement.exists({
    product: productId,
    store: storeId,
    type: 'opening_stock',
  });

  if (alreadyHasOpeningStock) {
    throw makeError('Opening stock has already been recorded for this product.', 409);
  }

  const previousStock = existing.currentStock;
  const newStock = previousStock + quantity;

  return applyMovement({
    productId,
    storeId,
    type: 'opening_stock',
    quantity,
    previousStock,
    newStock,
    reason,
    reference,
    createdBy,
  });
};