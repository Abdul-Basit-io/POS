import Customer from '../models/customer.model.js';
// NOTE: The Sale module does not exist in this project yet. This import — and the
// delete guard in deleteCustomer() that depends on it — is required by the spec's
// business rule ("cannot delete a customer with linked sales"), but this file will
// throw at import time until models/sale.model.js is created. Adjust the path once
// the Sale module is built, or temporarily comment out the guard if you need this
// module functional before Sale exists.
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
 * Ensures a store_owner cannot touch a customer that does not belong to their store.
 * Admins bypass this check entirely.
 */
const assertCustomerAccess = (req, customer) => {
  if (req.user.role !== "store_owner") return;

  const customerStoreId = customer.store?._id
    ? customer.store._id.toString()
    : customer.store?.toString();

  if (customerStoreId !== req.user.store.toString()) {
    const error = new Error(
      "You are not authorized to access another store's customer."
    );
    error.statusCode = 403;
    throw error;
  }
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

// @desc    Create a new customer
// @route   POST /customers
// @access  admin, store_owner
export const createCustomer = async (req, res) => {
  try {
    const { name, phone, email, address, notes, status } = req.body;

    const storeId = resolveStoreScope(req);
    if (!storeId) {
      return res.status(400).json({
        message: 'Store is required. Admin must specify a store to create a customer for.',
      });
    }

    const existing = await Customer.findOne({ store: storeId, phone });
    if (existing) {
      return res.status(409).json({
        message: 'A customer with this phone number already exists in this store.',
      });
    }

    const customer = await Customer.create({
      name,
      phone,
      email,
      address,
      notes,
      store: storeId,
      status: status || 'active',
      createdBy: req.user.userId,
      updatedBy: req.user.userId,
    });

    return res.status(201).json({
      message: 'Customer created successfully.',
      customer,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'A customer with this phone number already exists in this store.',
      });
    }
    console.error('createCustomer error:', error);
    return res.status(500).json({ message: 'Something went wrong while creating the customer.' });
  }
};

// @desc    Quick-create a customer from the POS Sale screen. If the phone
//          number already exists in this store, the existing customer is
//          returned instead of creating a duplicate.
// @route   POST /customers/quick-create
// @access  admin, store_owner
export const quickCreateCustomer = async (req, res) => {
  try {
    const { name, phone, email } = req.body;

    const storeId = resolveStoreScope(req);
    if (!storeId) {
      return res.status(400).json({
        message: 'Store is required. Admin must specify a store to create a customer for.',
      });
    }

    const existing = await Customer.findOne({ store: storeId, phone });
    if (existing) {
      return res.status(200).json({
        exists: true,
        customer: existing,
      });
    }

    const customer = await Customer.create({
      name,
      phone,
      email,
      store: storeId,
      createdBy: req.user.userId,
      updatedBy: req.user.userId,
    });

    return res.status(201).json({
      exists: false,
      customer,
    });
  } catch (error) {
    if (error.code === 11000) {
      // Race condition: another request created the same phone number a moment ago.
      const existing = await Customer.findOne({
        store: resolveStoreScope(req),
        phone: req.body.phone,
      });
      if (existing) {
        return res.status(200).json({ exists: true, customer: existing });
      }
      return res.status(409).json({
        message: 'A customer with this phone number already exists in this store.',
      });
    }
    console.error('quickCreateCustomer error:', error);
    return res.status(500).json({ message: 'Something went wrong while quick-creating the customer.' });
  }
};

// @desc    Update an existing customer
// @route   PATCH /customers/:id
// @access  admin, store_owner (own store only)
export const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    const customer = await Customer.findById(id);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    assertCustomerAccess(req, customer);

    const { name, phone, email, address, notes, status } = req.body;

    if (phone !== undefined) {
      const duplicate = await Customer.findOne({
        _id: { $ne: id },
        store: customer.store,
        phone,
      });

      if (duplicate) {
        return res.status(409).json({
          message: 'A customer with this phone number already exists in this store.',
        });
      }

      customer.phone = phone;
    }

    if (name !== undefined) customer.name = name;
    if (email !== undefined) customer.email = email;
    if (address !== undefined) customer.address = address;
    if (notes !== undefined) customer.notes = notes;
    if (status !== undefined) customer.status = status;

    customer.updatedBy = req.user.userId;

    await customer.save();

    return res.status(200).json({
      message: 'Customer updated successfully.',
      customer,
    });
  } catch (error) {
    if (error.statusCode === 403) {
      return res.status(403).json({ message: error.message });
    }
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'A customer with this phone number already exists in this store.',
      });
    }
    console.error('updateCustomer error:', error);
    return res.status(500).json({ message: 'Something went wrong while updating the customer.' });
  }
};

// @desc    Delete a customer (only if no sales reference it)
// @route   DELETE /customers/:id
// @access  admin, store_owner (own store only)
export const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    const customer = await Customer.findById(id);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    assertCustomerAccess(req, customer);

    const salesExist = await Sale.exists({ customer: id });
    if (salesExist) {
      return res.status(409).json({
        message: 'Customer cannot be deleted because sales exist.',
      });
    }

    await Customer.findByIdAndDelete(id);

    return res.status(200).json({
      message: 'Customer deleted successfully.',
    });
  } catch (error) {
    if (error.statusCode === 403) {
      return res.status(403).json({ message: error.message });
    }
    console.error('deleteCustomer error:', error);
    return res.status(500).json({ message: 'Something went wrong while deleting the customer.' });
  }
};

// @desc    Get a single customer by id
// @route   GET /customers/:id
// @access  admin, store_owner (own store only)
export const getCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    const customer = await Customer.findById(id)
      .populate('store', 'name')
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');

    if (!customer) {
      return res.status(404).json({ message: 'Customer not found.' });
    }

    assertCustomerAccess(req, customer);

    return res.status(200).json({
      message: 'Customer fetched successfully.',
      customer,
    });
  } catch (error) {
    if (error.statusCode === 403) {
      return res.status(403).json({ message: error.message });
    }
    console.error('getCustomer error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching the customer.' });
  }
};

// @desc    Get all customers (search, filter, paginate)
// @route   GET /customers
// @access  admin, store_owner (own store only)
export const getCustomers = async (req, res) => {
  try {
    const {
      search,
      status,
      startDate,
      endDate,
      page = '1',
      limit = '10',
      sortBy,
      sortOrder,
    } = req.query;

    const query = {};

    // Multi-tenancy enforcement
    if (req.user.role === 'store_owner') {
      query.store = req.user.store;
    } else if (req.user.role === 'admin' && req.query.store) {
      query.store = req.query.store;
    }
    // admin with no store query param sees customers across all stores

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    if (status) {
      query.status = status;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const { pageNumber, limitNumber, skip } = buildPagination(page, limit);
    const sort = buildSort(sortBy, sortOrder);

    const [customers, totalCustomers] = await Promise.all([
      Customer.find(query)
        .populate('store', 'name')
        .populate('createdBy', 'name email')
        .populate('updatedBy', 'name email')
        .sort(sort)
        .skip(skip)
        .limit(limitNumber),
      Customer.countDocuments(query),
    ]);

    return res.status(200).json({
      message: 'Customers fetched successfully.',
      customers,
      totalCustomers,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalCustomers / limitNumber) || 1,
    });
  } catch (error) {
    console.error('getCustomers error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching customers.' });
  }
};

// @desc    Lightweight typeahead lookup used while typing on the Sale screen.
//          Matches on phone, name, or email — whichever was provided.
// @route   GET /customers/search
// @access  admin, store_owner (own store only)
export const searchCustomers = async (req, res) => {
  try {
    const { phone, name, email } = req.query;

    const query = {};

    if (req.user.role === 'store_owner') {
      query.store = req.user.store;
    } else if (req.user.role === 'admin' && req.query.store) {
      query.store = req.query.store;
    }

    const conditions = [];
    if (phone) conditions.push({ phone: { $regex: phone, $options: 'i' } });
    if (name) conditions.push({ name: { $regex: name, $options: 'i' } });
    if (email) conditions.push({ email: { $regex: email, $options: 'i' } });

    if (conditions.length > 0) {
      query.$or = conditions;
    }

    // Typeahead — small, fast result set rather than full pagination.
    const customers = await Customer.find(query)
      .select('name phone email address status')
      .limit(10)
      .sort({ createdAt: -1 });

    return res.status(200).json({
      message: 'Customers fetched successfully.',
      customers,
    });
  } catch (error) {
    console.error('searchCustomers error:', error);
    return res.status(500).json({ message: 'Something went wrong while searching customers.' });
  }
};