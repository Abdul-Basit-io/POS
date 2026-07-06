import mongoose from 'mongoose';
import Product from '../models/product.model.js';
import Category from '../models/category.model.js';
import Sale from '../models/sale.model.js';

/**
 * Resolves the effective store scope for the current request.
 * - admin: may operate on any store (must supply `store` in body/query)
 * - store_owner: always locked to their own store (set by attachStoreScope middleware)
 */
const resolveStoreScope = (req) => {
  if (req.user.role === 'admin') {
    return req.body.store || req.query.store || null;
  }
  return req.user.store;
};

/**
 * Ensures a store_owner cannot touch a product that does not belong to their store.
 * Admins bypass this check entirely.
 */
const assertProductAccess = (req, product) => {
  if (req.user.role !== 'store_owner') return;

  const productStoreId = product.store?._id
    ? product.store._id.toString()
    : product.store?.toString();

  if (productStoreId !== req.user.store.toString()) {
    const error = new Error("You are not authorized to access another store's product.");
    error.statusCode = 403;
    throw error;
  }
};

/**
 * Confirms the given category exists and belongs to the same store as the product.
 * Prevents a product from ever being attached to another tenant's category.
 */
const assertCategoryBelongsToStore = async (categoryId, storeId) => {
  const category = await Category.findOne({ _id: categoryId, store: storeId });
  if (!category) {
    const error = new Error('Category not found for this store.');
    error.statusCode = 404;
    throw error;
  }
  return category;
};

/**
 * Generates a SKU that's unique within the given store.
 * Format: first 3 alphanumeric chars of the name (uppercased) + a random 4-digit suffix.
 * Falls back to a timestamp-based suffix if it collides repeatedly (extremely unlikely).
 */
const generateUniqueSku = async (storeId, name) => {
  const prefix = (name || 'PRD')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'X');

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const candidate = `${prefix}-${randomSuffix}`;
    // eslint-disable-next-line no-await-in-loop
    const exists = await Product.exists({ store: storeId, sku: candidate });
    if (!exists) return candidate;
  }

  return `${prefix}-${Date.now().toString().slice(-6)}`;
};

// @desc    Create a new product
// @route   POST /products
// @access  admin, store_owner
export const createProduct = async (req, res) => {
  try {
    const { name, image, category, currentStock, purchasePrice, salePrice, status } = req.body;

    const storeId = resolveStoreScope(req);
    if (!storeId) {
      return res.status(400).json({
        message: 'Store is required. Admin must specify a store to create a product for.',
      });
    }

    await assertCategoryBelongsToStore(category, storeId);

    const sku = await generateUniqueSku(storeId, name);

    const product = await Product.create({
      name,
      image,
      category,
      store: storeId,
      sku,
      currentStock,
      purchasePrice,
      salePrice,
      status: status || 'active',
      createdBy: req.user.userId,
      updatedBy: req.user.userId,
    });

    return res.status(201).json({
      message: 'Product created successfully.',
      product,
    });
  } catch (error) {
    if (error.statusCode === 404) {
      return res.status(404).json({ message: error.message });
    }
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A product with this SKU already exists.' });
    }
    console.error('createProduct error:', error);
    return res.status(500).json({ message: 'Something went wrong while creating the product.' });
  }
};

// @desc    Update an existing product
// @route   PATCH /products/:id
// @access  admin, store_owner (own store only)
export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    assertProductAccess(req, product);

    const { name, image, category, currentStock, purchasePrice, salePrice, status } = req.body;

    if (category !== undefined) {
      await assertCategoryBelongsToStore(category, product.store);
      product.category = category;
    }

    if (name !== undefined) product.name = name;
    if (image !== undefined) product.image = image;
    if (currentStock !== undefined) product.currentStock = currentStock;
    if (purchasePrice !== undefined) product.purchasePrice = purchasePrice;
    if (salePrice !== undefined) product.salePrice = salePrice;
    if (status !== undefined) product.status = status;

    product.updatedBy = req.user.userId;

    await product.save();

    return res.status(200).json({
      message: 'Product updated successfully.',
      product,
    });
  } catch (error) {
    if (error.statusCode === 403) {
      return res.status(403).json({ message: error.message });
    }
    if (error.statusCode === 404) {
      return res.status(404).json({ message: error.message });
    }
    if (error.code === 11000) {
      return res.status(409).json({ message: 'A product with this SKU already exists.' });
    }
    console.error('updateProduct error:', error);
    return res.status(500).json({ message: 'Something went wrong while updating the product.' });
  }
};

// @desc    Delete a product (only if it has no sale history)
// @route   DELETE /products/:id
// @access  admin, store_owner (own store only)
export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    assertProductAccess(req, product);

    // Sale.items is an embedded array of frozen snapshots (see sale.model.js),
    // so `'items.product': id` matches any Sale document that has ever sold
    // this product, regardless of how old. Without this check, deleting a
    // product that's been sold would leave every historical Sale pointing at
    // a Product that no longer exists — breaking .populate('items.product')
    // anywhere it's used, and silently corrupting reports/audit trails that
    // rely on that reference still resolving.
    const saleExists = await Sale.exists({ 'items.product': id });
    if (saleExists) {
      return res.status(409).json({
        message: 'Product cannot be deleted because it has sale history. Consider marking it as inactive instead.',
      });
    }

    await Product.findByIdAndDelete(id);

    return res.status(200).json({
      message: 'Product deleted successfully.',
    });
  } catch (error) {
    if (error.statusCode === 403) {
      return res.status(403).json({ message: error.message });
    }
    console.error('deleteProduct error:', error);
    return res.status(500).json({ message: 'Something went wrong while deleting the product.' });
  }
};

// @desc    Get a single product by id
// @route   GET /products/:id
// @access  admin, store_owner (own store only)
export const getProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id)
      .populate('category', 'name')
      .populate('store', 'name')
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');

    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    assertProductAccess(req, product);

    return res.status(200).json({
      message: 'Product fetched successfully.',
      product,
    });
  } catch (error) {
    if (error.statusCode === 403) {
      return res.status(403).json({ message: error.message });
    }
    console.error('getProduct error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching the product.' });
  }
};

// @desc    Get all products (search, filter, paginate)
// @route   GET /products
// @access  admin, store_owner (own store only)
export const getProducts = async (req, res) => {
  try {
    const {
      search,
      category,
      status,
      page = '1',
      limit = '10',
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const query = {};

    // Multi-tenancy enforcement
    if (req.user.role === 'store_owner') {
      query.store = req.user.store;
    } else if (req.user.role === 'admin' && req.query.store) {
      query.store = req.query.store;
    }
    // admin with no store query param sees products across all stores

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
      ];
    }

    if (category) {
      query.category = category;
    }

    if (status) {
      query.status = status;
    }

    const pageNumber = Math.max(parseInt(page, 10), 1);
    const limitNumber = Math.max(parseInt(limit, 10), 1);
    const skip = (pageNumber - 1) * limitNumber;

    const sortDirection = sortOrder === 'asc' ? 1 : -1;
    const sort = { [sortBy]: sortDirection };

    const [products, totalProducts] = await Promise.all([
      Product.find(query)
        .populate('category', 'name')
        .populate('store', 'name')
        .populate('createdBy', 'name email')
        .populate('updatedBy', 'name email')
        .sort(sort)
        .skip(skip)
        .limit(limitNumber),
      Product.countDocuments(query),
    ]);

    return res.status(200).json({
      message: 'Products fetched successfully.',
      products,
      totalProducts,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalProducts / limitNumber) || 1,
    });
  } catch (error) {
    console.error('getProducts error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching products.' });
  }
};