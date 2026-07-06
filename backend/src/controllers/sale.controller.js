import mongoose from 'mongoose';
import Sale from '../models/sale.model.js';
import Product from '../models/product.model.js';
import Customer from '../models/customer.model.js';
import * as inventoryService from '../services/inventory.service.js';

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
 * Ensures a store_owner cannot touch a sale that does not belong to their store.
 * Admins bypass this check entirely.
 */
const assertSaleAccess = (req, sale) => {
  if (req.user.role !== "store_owner") return;

  const saleStoreId = sale.store?._id
    ? sale.store._id.toString()
    : sale.store?.toString();

  if (saleStoreId !== req.user.store.toString()) {
    const error = new Error(
      "You are not authorized to access another store's sale."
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

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

// @desc    Create a new sale
// @route   POST /sales
// @access  admin, store_owner
//
// NOTE ON TRANSACTIONS: The Sale document itself is written inside a Mongo
// transaction. Stock movements, however, go through inventory.service.js,
// which — per the existing architecture — opens and commits its own
// transaction *per call* and cannot be modified to join an external session.
// True cross-collection atomicity across "Sale insert" + "N inventory
// decrements" therefore isn't achievable with a single native transaction
// without touching Inventory Service, which is out of scope.
//
// Instead this uses a saga/compensation pattern to keep the two consistent:
//   1. Validate everything up front (store/product ownership, stock levels).
//   2. Decrement stock for each item one at a time via Inventory Service.
//   3. If any decrement fails partway through, every already-decremented
//      item is reversed with a compensating `increaseStock` call before the
//      Sale transaction is aborted — so a failed sale never leaves stock
//      short.
//   4. Only once every item's stock has been successfully decremented is the
//      Sale document committed.
export const createSale = async (req, res) => {
  const {
    customer,
    items,
    discount = 0,
    tax = 0,
    paymentMethod,
    paymentStatus,
    amountPaid = 0,
    notes = '',
  } = req.body;

  const storeId = resolveStoreScope(req);
  if (!storeId) {
    return res.status(400).json({
      message: 'Store is required. Admin must specify a store to create a sale for.',
    });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'A sale must contain at least one product.' });
  }

  const dbSession = await mongoose.startSession();
  dbSession.startTransaction();

  // Tracks items whose stock has already been decremented, so they can be
  // reversed if a later item in the same sale fails.
  const processedItems = [];

  try {
    // Optional customer must belong to the same store.
    if (customer) {
      const customerDoc = await Customer.findOne({ _id: customer, store: storeId }).session(dbSession);
      if (!customerDoc) {
        await dbSession.abortTransaction();
        return res.status(404).json({ message: 'Customer not found for this store.' });
      }
    }

    // Pass 1: validate every item and build immutable snapshots before
    // touching any stock, so a bad line item further down the cart never
    // triggers a partial decrement.
    const saleItems = [];

    for (const rawItem of items) {
      const { product: productId, quantity, discount: itemDiscount = 0, tax: itemTax = 0 } = rawItem;

      if (!(quantity > 0)) {
        await dbSession.abortTransaction();
        return res.status(400).json({ message: 'Quantity must be greater than zero.' });
      }

      const product = await Product.findById(productId).session(dbSession);

      if (!product) {
        await dbSession.abortTransaction();
        return res.status(404).json({ message: 'Product not found.' });
      }

      if (product.store.toString() !== storeId.toString()) {
        await dbSession.abortTransaction();
        return res.status(403).json({
          message: `Product "${product.name}" does not belong to this store.`,
        });
      }

      const salePrice = rawItem.salePrice !== undefined ? rawItem.salePrice : product.salePrice;

      if (!(salePrice > 0)) {
        await dbSession.abortTransaction();
        return res.status(400).json({ message: 'Sale price must be greater than zero.' });
      }

      if (product.currentStock < quantity) {
        await dbSession.abortTransaction();
        return res.status(409).json({
          message: `Insufficient stock for ${product.name}.`,
        });
      }

      const subtotal = round2(quantity * salePrice);
      const total = round2(subtotal - itemDiscount + itemTax);

      saleItems.push({
        product: product._id,
        productName: product.name,
        sku: product.sku,
        quantity,
        purchasePrice: product.purchasePrice,
        salePrice,
        subtotal,
        discount: itemDiscount,
        tax: itemTax,
        total,
      });
    }

    const itemsSubtotal = round2(saleItems.reduce((sum, item) => sum + item.subtotal, 0));

    // BUGFIX: grandTotal previously only applied the order-level discount/tax
    // and silently dropped every line item's own discount/tax, even though
    // those are baked into each item.total. That meant the sum of the line
    // totals shown on the invoice never matched grandTotal. Aggregate the
    // per-item discount/tax into the sale-level discount/tax so the two
    // always reconcile: grandTotal === itemsSubtotal - discount + tax, and
    // discount/tax === (order-level adjustment) + (sum of every line's own).
    const itemsDiscountTotal = round2(saleItems.reduce((sum, item) => sum + item.discount, 0));
    const itemsTaxTotal = round2(saleItems.reduce((sum, item) => sum + item.tax, 0));
    const totalDiscount = round2(discount + itemsDiscountTotal);
    const totalTax = round2(tax + itemsTaxTotal);

    const grandTotal = round2(itemsSubtotal - totalDiscount + totalTax);
    const amountDue = round2(Math.max(grandTotal - amountPaid, 0));

    const invoiceNumber = await Sale.generateInvoiceNumber(storeId, dbSession);

    const [sale] = await Sale.create(
      [
        {
          invoiceNumber,
          store: storeId,
          customer: customer || null,
          items: saleItems,
          subtotal: itemsSubtotal,
          discount: totalDiscount,
          tax: totalTax,
          grandTotal,
          paymentMethod,
          paymentStatus,
          amountPaid,
          amountDue,
          notes,
          status: 'completed',
          createdBy: req.user.userId,
          updatedBy: req.user.userId,
        },
      ],
      { session: dbSession }
    );

    // Pass 2: decrement stock for each item via Inventory Service. Each call
    // is its own atomic unit (see note above) — track what succeeds so it
    // can be compensated if a later item fails.
    for (const item of saleItems) {
      // eslint-disable-next-line no-await-in-loop
      await inventoryService.decreaseStock({
        productId: item.product,
        storeId,
        type: 'sale',
        quantity: item.quantity,
        reason: `Sale ${invoiceNumber}`,
        reference: { model: 'Sale', id: sale._id },
        createdBy: req.user.userId,
      });
      processedItems.push(item);
    }

    await dbSession.commitTransaction();

    const populatedSale = await Sale.findById(sale._id)
      .populate('customer', 'name phone email')
      .populate('createdBy', 'name email');

    return res.status(201).json({
      message: 'Sale created successfully.',
      sale: populatedSale,
    });
  } catch (error) {
    if (dbSession.inTransaction()) {
      await dbSession.abortTransaction();
    }

    // Compensate any stock that was already decremented before the failure.
    for (const item of processedItems) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await inventoryService.increaseStock({
          productId: item.product,
          storeId,
          type: 'return',
          quantity: item.quantity,
          reason: 'Automatic rollback of failed sale creation',
          createdBy: req.user.userId,
        });
      } catch (compensationError) {
        // Logged, not thrown — surfacing the original error takes priority,
        // but a failed compensation must not be silently lost.
        console.error('createSale rollback compensation failed:', compensationError);
      }
    }

    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('createSale error:', error);
    return res.status(500).json({ message: 'Something went wrong while creating the sale.' });
  } finally {
    await dbSession.endSession();
  }
};

// @desc    Get a single sale by id
// @route   GET /sales/:id
// @access  admin, store_owner (own store only)
export const getSaleById = async (req, res) => {
  try {
    const { id } = req.params;

    const sale = await Sale.findById(id)
      .populate('customer', 'name phone email')
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');

    if (!sale) {
      return res.status(404).json({ message: 'Sale not found.' });
    }

    assertSaleAccess(req, sale);

    return res.status(200).json({
      message: 'Sale fetched successfully.',
      sale,
    });
  } catch (error) {
    if (error.statusCode === 403) {
      return res.status(403).json({ message: error.message });
    }
    console.error('getSaleById error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching the sale.' });
  }
};

// @desc    Get all sales (search, filter, paginate)
// @route   GET /sales
// @access  admin, store_owner (own store only)
export const getSales = async (req, res) => {
  try {
    const {
      search,
      paymentStatus,
      paymentMethod,
      status,
      customer,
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
    // admin with no store query param sees sales across all stores

    if (paymentStatus) query.paymentStatus = paymentStatus;
    if (paymentMethod) query.paymentMethod = paymentMethod;
    if (status) query.status = status;
    if (customer) query.customer = customer;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    if (search) {
      // Search spans invoice number (on Sale) plus customer name/phone (on
      // Customer) — resolve matching customer ids first, then OR both
      // conditions together.
      const customerScope = {};
      if (query.store) customerScope.store = query.store;

      const matchingCustomers = await Customer.find({
        ...customerScope,
        $or: [{ name: { $regex: search, $options: 'i' } }, { phone: { $regex: search, $options: 'i' } }],
      }).select('_id');

      query.$or = [
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { customer: { $in: matchingCustomers.map((c) => c._id) } },
      ];
    }

    const { pageNumber, limitNumber, skip } = buildPagination(page, limit);
    const sort = buildSort(sortBy, sortOrder);

    const [sales, totalSales] = await Promise.all([
      Sale.find(query)
        .populate('customer', 'name phone email')
        .populate('createdBy', 'name email')
        .sort(sort)
        .skip(skip)
        .limit(limitNumber),
      Sale.countDocuments(query),
    ]);

    return res.status(200).json({
      message: 'Sales fetched successfully.',
      sales,
      totalSales,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalSales / limitNumber) || 1,
    });
  } catch (error) {
    console.error('getSales error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching sales.' });
  }
};

// @desc    Update a sale's notes. Items, quantities and prices are immutable
//          after invoice creation — only notes may change.
// @route   PATCH /sales/:id/notes
// @access  admin, store_owner (own store only)
export const updateSaleNotes = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;

    const sale = await Sale.findById(id);
    if (!sale) {
      return res.status(404).json({ message: 'Sale not found.' });
    }

    assertSaleAccess(req, sale);

    sale.notes = notes;
    sale.updatedBy = req.user.userId;
    await sale.save();

    return res.status(200).json({
      message: 'Sale notes updated successfully.',
      sale,
    });
  } catch (error) {
    if (error.statusCode === 403) {
      return res.status(403).json({ message: error.message });
    }
    console.error('updateSaleNotes error:', error);
    return res.status(500).json({ message: 'Something went wrong while updating the sale notes.' });
  }
};

// @desc    Cancel a sale. The sale is never deleted — its status flips to
//          "cancelled" and every item's stock is restored via Inventory
//          Service with a reverse movement.
// @route   PATCH /sales/:id/cancel
// @access  admin, store_owner (own store only)
export const cancelSale = async (req, res) => {
  try {
    const { id } = req.params;

    const sale = await Sale.findById(id);
    if (!sale) {
      return res.status(404).json({ message: 'Sale not found.' });
    }

    assertSaleAccess(req, sale);

    if (sale.status === 'cancelled') {
      return res.status(409).json({ message: 'This sale has already been cancelled.' });
    }

    // Restore stock for every item. Same caveat as createSale: Inventory
    // Service manages its own transaction per call, so this loop is a best
    // effort in-order restoration rather than a single atomic operation. If
    // one item fails to restore, we stop and report which item failed
    // rather than silently leaving stock partially restored and marking the
    // sale cancelled anyway.
    for (const item of sale.items) {
      // eslint-disable-next-line no-await-in-loop
      await inventoryService.increaseStock({
        productId: item.product,
        storeId: sale.store,
        type: 'return',
        quantity: item.quantity,
        reason: `Cancellation of sale ${sale.invoiceNumber}`,
        reference: { model: 'Sale', id: sale._id },
        createdBy: req.user.userId,
      });
    }

    sale.status = 'cancelled';
    sale.updatedBy = req.user.userId;
    await sale.save();

    return res.status(200).json({
      message: 'Sale cancelled successfully.',
      sale,
    });
  } catch (error) {
    if (error.statusCode === 403) {
      return res.status(403).json({ message: error.message });
    }
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('cancelSale error:', error);
    return res.status(500).json({ message: 'Something went wrong while cancelling the sale.' });
  }
};

// @desc    Update payment status/amount for a sale (e.g. partial -> paid)
// @route   PATCH /sales/:id/payment
export const updateSalePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentStatus, amountPaid } = req.body;

    const sale = await Sale.findById(id);
    if (!sale) {
      return res.status(404).json({ message: 'Sale not found.' });
    }

    assertSaleAccess(req, sale);

    if (sale.status === 'cancelled') {
      return res.status(409).json({ message: 'Cannot update payment on a cancelled sale.' });
    }

    if (amountPaid !== undefined) {
      sale.amountPaid = amountPaid;
      sale.amountDue = round2(Math.max(sale.grandTotal - amountPaid, 0));
    }
    if (paymentStatus) {
      sale.paymentStatus = paymentStatus;
    }
    sale.updatedBy = req.user.userId;
    await sale.save();

    return res.status(200).json({ message: 'Sale payment updated successfully.', sale });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('updateSalePayment error:', error);
    return res.status(500).json({ message: 'Something went wrong while updating payment.' });
  }
};