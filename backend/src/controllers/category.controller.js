import mongoose from 'mongoose';
import Category from '../models/category.model.js';
import Product from '../models/product.model.js'; // adjust path if your Product model lives elsewhere
import Store from '../models/store.model.js';

// Enhancement #2: whitelist of fields getCategories is allowed to sort by.
// Sorting by an arbitrary/non-existent field is a silent no-op in Mongo
// (no error, just a meaningless "sort"), so this keeps the behavior
// predictable and also closes off sorting by internal/irrelevant fields.
const ALLOWED_SORT_FIELDS = ['name', 'status', 'createdAt', 'updatedAt'];

// Enhancement #5: hard cap on how large a page size a client can request.
// Without this, `?limit=999999` forces Mongo to build a huge result set and
// serialize it in one response — a single client (malicious or just buggy)
// can turn that into a self-inflicted DoS.
const MAX_LIMIT = 100;

/**
 * Resolves the effective store scope for the current request.
 * - admin: may operate on any store (must supply `store` in body/query when creating/listing across stores)
 * - store_owner: is always locked to their own store — req.user.store is set by the
 *   attachStoreScope middleware, since it isn't carried in the JWT itself.
 */
const resolveStoreScope = (req) => {
  if (req.user.role === 'admin') {
    return req.body.store || req.query.store || null;
  }
  return req.user.store;
};

/**
 * Ensures a store_owner cannot touch a category that does not belong to their store.
 * Admins bypass this check entirely.
 */
const assertCategoryAccess = (req, category) => {
  if (req.user.role !== 'store_owner') return;

  const categoryStoreId = category.store?._id
    ? category.store._id.toString()
    : category.store?.toString();

  if (categoryStoreId !== req.user.store.toString()) {
    const error = new Error("You are not authorized to access another store's category.");
    error.statusCode = 403;
    throw error;
  }
};

// @desc    Create a new category
// @route   POST /categories
// @access  admin, store_owner
// Note: req.body is already validated + trimmed by createCategorySchema (Zod) before this runs.
export const createCategory = async (req, res) => {
  try {
    const { name, status } = req.body;

    const storeId = resolveStoreScope(req);

    if (!storeId) {
      return res.status(400).json({
        message: 'Store is required. Admin must specify a store to create a category for.',
      });
    }

    // Enhancement #1: an admin can pass any string as `store` in the body/
    // query — without this check, a typo'd or stale store ID silently
    // creates a category with a dangling reference that will never resolve
    // via .populate('store') and can never be reached through the normal
    // store_owner flow (since no user's req.user.store will ever match it).
    const store = await Store.findById(storeId);
    if (!store) {
      return res.status(404).json({ message: 'Store not found.' });
    }

    const existingCategory = await Category.findOne({ store: storeId, name });
    if (existingCategory) {
      return res.status(409).json({
        message: 'A category with this name already exists in this store.',
      });
    }

    const category = await Category.create({
      name,
      store: storeId,
      status: status || 'active',
      createdBy: req.user.userId,
      updatedBy: req.user.userId,
    });

    return res.status(201).json({
      message: 'Category created successfully.',
      category,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'A category with this name already exists in this store.',
      });
    }
    console.error('createCategory error:', error);
    return res.status(500).json({ message: 'Something went wrong while creating the category.' });
  }
};

// @desc    Update an existing category
// @route   PATCH /categories/:id
// @access  admin, store_owner (own store only)
// Note: req.params.id is validated by categoryIdParamSchema, req.body by updateCategorySchema.
export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found.' });
    }

    assertCategoryAccess(req, category);

    const { name, status } = req.body;

    if (name !== undefined) {
      const duplicate = await Category.findOne({
        _id: { $ne: id },
        store: category.store,
        name,
      });

      if (duplicate) {
        return res.status(409).json({
          message: 'A category with this name already exists in this store.',
        });
      }

      category.name = name;
    }

    if (status !== undefined) {
      category.status = status;
    }

    category.updatedBy = req.user.userId;

    await category.save();

    return res.status(200).json({
      message: 'Category updated successfully.',
      category,
    });
  } catch (error) {
    if (error.statusCode === 403) {
      return res.status(403).json({ message: error.message });
    }
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'A category with this name already exists in this store.',
      });
    }
    console.error('updateCategory error:', error);
    return res.status(500).json({ message: 'Something went wrong while updating the category.' });
  }
};

// @desc    Delete a category (only if no products reference it)
// @route   DELETE /categories/:id
// @access  admin, store_owner (own store only)
// Enhancement #3: the existence check and the delete now run inside a
// single transaction. Without this, two requests racing against each other
// could interleave as: [check: no products] -> [other request creates a
// product against this category] -> [delete category] -> a Product is left
// pointing at a category that no longer exists. Wrapping both operations in
// one transaction means Mongo serializes them against the same snapshot,
// closing that window. Requires a replica set, same as createStore's
// existing transaction usage — flag if you're on a standalone mongod.
export const deleteCategory = async (req, res) => {
  const dbSession = await mongoose.startSession();
  dbSession.startTransaction();

  try {
    const { id } = req.params;

    const category = await Category.findById(id).session(dbSession);
    if (!category) {
      await dbSession.abortTransaction();
      return res.status(404).json({ message: 'Category not found.' });
    }

    assertCategoryAccess(req, category);

    const productExists = await Product.exists({ category: id }).session(dbSession);
    if (productExists) {
      await dbSession.abortTransaction();
      return res.status(409).json({
        message: 'Category cannot be deleted because products are assigned to it.',
      });
    }

    await Category.findByIdAndDelete(id).session(dbSession);

    await dbSession.commitTransaction();

    return res.status(200).json({
      message: 'Category deleted successfully.',
    });
  } catch (error) {
    if (dbSession.inTransaction()) {
      await dbSession.abortTransaction();
    }

    if (error.statusCode === 403) {
      return res.status(403).json({ message: error.message });
    }
    console.error('deleteCategory error:', error);
    return res.status(500).json({ message: 'Something went wrong while deleting the category.' });
  } finally {
    await dbSession.endSession();
  }
};

// @desc    Get a single category by id
// @route   GET /categories/:id
// @access  admin, store_owner (own store only)
export const getCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const category = await Category.findById(id)
      .populate('store', 'name')
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');

    if (!category) {
      return res.status(404).json({ message: 'Category not found.' });
    }

    assertCategoryAccess(req, category);

    return res.status(200).json({
      message: 'Category fetched successfully.',
      category,
    });
  } catch (error) {
    if (error.statusCode === 403) {
      return res.status(403).json({ message: error.message });
    }
    console.error('getCategory error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching the category.' });
  }
};

// @desc    Get all categories (search, filter, paginate)
// @route   GET /categories
// @access  admin, store_owner (own store only)
// Note: req.query is validated + coerced by getCategoriesQuerySchema before this runs.
export const getCategories = async (req, res) => {
  try {
    const {
      search,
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
    // admin with no store query param sees categories across all stores

    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    if (status) {
      query.status = status;
    }

    const pageNumber = Math.max(parseInt(page, 10), 1);
    // Enhancement #5: clamp limit to MAX_LIMIT in addition to the existing
    // floor of 1.
    const limitNumber = Math.min(Math.max(parseInt(limit, 10), 1), MAX_LIMIT);
    const skip = (pageNumber - 1) * limitNumber;

    // Enhancement #2: fall back to 'createdAt' if sortBy isn't one of the
    // whitelisted fields, instead of trusting the raw query param directly.
    const safeSortBy = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'createdAt';
    const sortDirection = sortOrder === 'asc' ? 1 : -1;
    const sort = { [safeSortBy]: sortDirection };

    const [categories, totalCategories] = await Promise.all([
      Category.find(query)
        .populate('store', 'name')
        .populate('createdBy', 'name email')
        .populate('updatedBy', 'name email')
        .sort(sort)
        .skip(skip)
        .limit(limitNumber),
      Category.countDocuments(query),
    ]);

    return res.status(200).json({
      message: 'Categories fetched successfully.',
      categories,
      totalCategories,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalCategories / limitNumber) || 1,
    });
  } catch (error) {
    console.error('getCategories error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching categories.' });
  }
};