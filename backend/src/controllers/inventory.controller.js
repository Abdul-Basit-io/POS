import Product from '../models/product.model.js';
import InventoryMovement from '../models/inventoryMovement.model.js';
import * as inventoryService from '../services/inventory.service.js';

/**
 * Loads a product and confirms it belongs to the caller's store scope.
 * Admins may act on any store's product; store_owners only their own.
 */
const loadScopedProduct = async (req, productId) => {
  const product = await Product.findById(productId);

  if (!product) {
    const error = new Error('Product not found.');
    error.statusCode = 404;
    throw error;
  }

  if (req.user.role === 'store_owner' && product.store.toString() !== req.user.store.toString()) {
    const error = new Error("You are not authorized to access another store's product.");
    error.statusCode = 403;
    throw error;
  }

  return product;
};

const buildPagination = (page = '1', limit = '10') => {
  const pageNumber = Math.max(parseInt(page, 10), 1);
  const limitNumber = Math.max(parseInt(limit, 10), 1);
  const skip = (pageNumber - 1) * limitNumber;
  return { pageNumber, limitNumber, skip };
};

const buildSort = (sortBy = 'createdAt', sortOrder = 'desc') => ({
  [sortBy]: sortOrder === 'asc' ? 1 : -1,
});

// @desc    Get inventory movement history (all products, filterable)
// @route   GET /inventory
// @access  admin, store_owner (own store only)
export const getInventoryHistory = async (req, res) => {
  try {
    const { product, type, startDate, endDate, page = '1', limit = '10', sortBy, sortOrder } = req.query;

    const query = {};

    // Multi-tenancy enforcement
    if (req.user.role === 'store_owner') {
      query.store = req.user.store;
    } else if (req.user.role === 'admin' && req.query.store) {
      query.store = req.query.store;
    }
    // admin with no store query param sees movements across all stores

    if (product) query.product = product;
    if (type) query.type = type;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const { pageNumber, limitNumber, skip } = buildPagination(page, limit);
    const sort = buildSort(sortBy, sortOrder);

    const [movements, totalMovements] = await Promise.all([
      InventoryMovement.find(query)
        .populate('product', 'name sku')
        .populate('createdBy', 'name email')
        .sort(sort)
        .skip(skip)
        .limit(limitNumber),
      InventoryMovement.countDocuments(query),
    ]);

    return res.status(200).json({
      message: 'Inventory history fetched successfully.',
      movements,
      totalMovements,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalMovements / limitNumber) || 1,
    });
  } catch (error) {
    console.error('getInventoryHistory error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching inventory history.' });
  }
};

// @desc    Get inventory movement history for a single product
// @route   GET /inventory/product/:productId
// @access  admin, store_owner (own store only)
export const getProductInventoryHistory = async (req, res) => {
  try {
    const { productId } = req.params;
    const { type, startDate, endDate, page = '1', limit = '10', sortBy, sortOrder } = req.query;

    const product = await loadScopedProduct(req, productId);

    const query = { product: product._id, store: product.store };

    if (type) query.type = type;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const { pageNumber, limitNumber, skip } = buildPagination(page, limit);
    const sort = buildSort(sortBy, sortOrder);

    const [movements, totalMovements] = await Promise.all([
      InventoryMovement.find(query)
        .populate('product', 'name sku')
        .populate('createdBy', 'name email')
        .sort(sort)
        .skip(skip)
        .limit(limitNumber),
      InventoryMovement.countDocuments(query),
    ]);

    return res.status(200).json({
      message: 'Product inventory history fetched successfully.',
      movements,
      totalMovements,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalMovements / limitNumber) || 1,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('getProductInventoryHistory error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching product inventory history.' });
  }
};

// @desc    Get all products at or below their minimum stock threshold
// @route   GET /inventory/low-stock
// @access  admin, store_owner (own store only)
export const getLowStockProducts = async (req, res) => {
  try {
    const { page = '1', limit = '10', sortBy, sortOrder } = req.query;

    const query = { $expr: { $lte: ['$currentStock', '$minimumStock'] } };

    if (req.user.role === 'store_owner') {
      query.store = req.user.store;
    } else if (req.user.role === 'admin' && req.query.store) {
      query.store = req.query.store;
    }

    const { pageNumber, limitNumber, skip } = buildPagination(page, limit);
    const sort = buildSort(sortBy, sortOrder);

    const [products, totalProducts] = await Promise.all([
      Product.find(query)
        .populate('category', 'name')
        .populate('store', 'name')
        .sort(sort)
        .skip(skip)
        .limit(limitNumber),
      Product.countDocuments(query),
    ]);

    return res.status(200).json({
      message: 'Low stock products fetched successfully.',
      products,
      totalProducts,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalProducts / limitNumber) || 1,
    });
  } catch (error) {
    console.error('getLowStockProducts error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching low stock products.' });
  }
};

// @desc    Record a manual stock adjustment (correction, write-off, recount)
// @route   POST /inventory/adjustment
// @access  admin, store_owner (own store only)
export const stockAdjustment = async (req, res) => {
  try {
    const { productId, newStock, reason, reference } = req.body;

    const product = await loadScopedProduct(req, productId);

    const { product: updatedProduct, movement } = await inventoryService.adjustStock({
      productId: product._id,
      storeId: product.store,
      newStock,
      reason,
      reference,
      createdBy: req.user.userId,
    });

    return res.status(201).json({
      message: 'Stock adjustment recorded successfully.',
      product: updatedProduct,
      movement,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('stockAdjustment error:', error);
    return res.status(500).json({ message: 'Something went wrong while recording the stock adjustment.' });
  }
};

// @desc    Record the opening stock for a product
// @route   POST /inventory/opening-stock
// @access  admin, store_owner (own store only)
export const openingStock = async (req, res) => {
  try {
    const { productId, quantity, reason, reference } = req.body;

    const product = await loadScopedProduct(req, productId);

    const { product: updatedProduct, movement } = await inventoryService.openingStock({
      productId: product._id,
      storeId: product.store,
      quantity,
      reason,
      reference,
      createdBy: req.user.userId,
    });

    return res.status(201).json({
      message: 'Opening stock recorded successfully.',
      product: updatedProduct,
      movement,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('openingStock error:', error);
    return res.status(500).json({ message: 'Something went wrong while recording opening stock.' });
  }
};