import mongoose from 'mongoose';
import Sale from '../models/sale.model.js';
import Product from '../models/product.model.js';
import Category from '../models/category.model.js';
import Customer from '../models/customer.model.js';
import Store from '../models/store.model.js';

const { ObjectId } = mongoose.Types;

const PAYMENT_METHODS = ['cash', 'card', 'bank_transfer', 'mobile_wallet', 'mixed'];
const PAYMENT_STATUSES = ['paid', 'partial', 'unpaid'];
const DATE_FILTERS = ['today', 'yesterday', 'last7days', 'last30days', 'thisMonth', 'lastMonth'];

// A product at 0 stock is reported as "out of stock" rather than double-counted
// under "low stock" — the two summary cards are meant to be mutually exclusive.
const LOW_STOCK_MATCH = { $expr: { $lte: ['$currentStock', '$minimumStock'] }, currentStock: { $gt: 0 } };
const OUT_OF_STOCK_MATCH = { currentStock: 0 };

// --------------------------------------------------------------------------
// Store scope
// --------------------------------------------------------------------------

/**
 * Resolves the store scope for the dashboard, matching the multi-tenancy
 * pattern used across every other module:
 * - store_owner: always locked to their own store.
 * - admin: sees complete SaaS-wide analytics by default, or a single store's
 *   analytics if `?store=` is supplied.
 * Returns a Mongo match fragment — `{}` means "no store restriction".
 */
export const buildStoreMatch = (req) => {
  if (req.user.role === 'store_owner') {
    if (!req.user.store) {
      throw new Error('store_owner user has no store assigned — check auth middleware / User model.');
    }
    return { store: new ObjectId(req.user.store) };
  }

  if (req.user.role === 'admin' && req.query.store) {
    return { store: new ObjectId(req.query.store) };
  }

  return {};
};

// --------------------------------------------------------------------------
// Date range resolution
// --------------------------------------------------------------------------

const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
const endOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);

/**
 * Resolves the { start, end } window used by the date-filterable widgets
 * (topSellingProducts, categorySales, paymentMethods, paymentStatus).
 * An explicit startDate/endDate pair always wins over `filter`. With
 * neither supplied, defaults to the last 30 days so the dashboard isn't
 * empty on first load.
 */
export const getDateRange = (filter, startDate, endDate) => {
  const now = new Date();

  if (startDate && endDate) {
    return { start: startOfDay(new Date(startDate)), end: endOfDay(new Date(endDate)) };
  }

  switch (filter) {
    case 'today':
      return { start: startOfDay(now), end: endOfDay(now) };

    case 'yesterday': {
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      return { start: startOfDay(yesterday), end: endOfDay(yesterday) };
    }

    case 'last7days': {
      const start = new Date(now);
      start.setDate(start.getDate() - 6);
      return { start: startOfDay(start), end: endOfDay(now) };
    }

    case 'last30days': {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      return { start: startOfDay(start), end: endOfDay(now) };
    }

    case 'thisMonth': {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return { start: startOfDay(start), end: endOfDay(now) };
    }

    case 'lastMonth': {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      return { start: startOfDay(start), end: endOfDay(end) };
    }

    default: {
      const start = new Date(now);
      start.setDate(start.getDate() - 29);
      return { start: startOfDay(start), end: endOfDay(now) };
    }
  }
};

// --------------------------------------------------------------------------
// Summary cards
// --------------------------------------------------------------------------

const getSummary = async (storeMatch) => {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalProducts,
    activeProducts,
    inactiveProducts,
    lowStockProducts,
    outOfStockProducts,
    totalCategories,
    totalCustomers,
    todayAgg,
    monthAgg,
    totalAgg,
  ] = await Promise.all([
    Product.countDocuments({ ...storeMatch }),
    Product.countDocuments({ ...storeMatch, status: 'active' }),
    Product.countDocuments({ ...storeMatch, status: 'inactive' }),
    Product.countDocuments({ ...storeMatch, ...LOW_STOCK_MATCH }),
    Product.countDocuments({ ...storeMatch, ...OUT_OF_STOCK_MATCH }),
    Category.countDocuments({ ...storeMatch }),
    Customer.countDocuments({ ...storeMatch }),
    Sale.aggregate([
      { $match: { ...storeMatch, status: 'completed', createdAt: { $gte: todayStart, $lte: todayEnd } } },
      { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$grandTotal' } } },
    ]),
    Sale.aggregate([
      { $match: { ...storeMatch, status: 'completed', createdAt: { $gte: monthStart, $lte: todayEnd } } },
      { $group: { _id: null, revenue: { $sum: '$grandTotal' } } },
    ]),
    Sale.aggregate([
      { $match: { ...storeMatch, status: 'completed' } },
      { $group: { _id: null, revenue: { $sum: '$grandTotal' } } },
    ]),
  ]);

  return {
    totalProducts,
    activeProducts,
    inactiveProducts,
    lowStockProducts,
    outOfStockProducts,
    totalCategories,
    totalCustomers,
    todaySalesCount: todayAgg[0]?.count || 0,
    todayRevenue: todayAgg[0]?.revenue || 0,
    thisMonthRevenue: monthAgg[0]?.revenue || 0,
    totalRevenue: totalAgg[0]?.revenue || 0,
  };
};

// --------------------------------------------------------------------------
// Recent sales
// --------------------------------------------------------------------------

const getRecentSales = async (storeMatch) =>
  Sale.find({ ...storeMatch })
    .populate('customer', 'name phone email')
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(10);

// --------------------------------------------------------------------------
// Low stock
// --------------------------------------------------------------------------

const getLowStock = async (storeMatch) =>
  Product.find({ ...storeMatch, ...LOW_STOCK_MATCH })
    .populate('category', 'name')
    .populate('store', 'name')
    .sort({ currentStock: 1 })
    .limit(10);

// --------------------------------------------------------------------------
// Top selling products
// --------------------------------------------------------------------------
// Uses the productName/sku snapshot already stored on each sale item instead
// of $lookup-ing Product, since that snapshot is the historically accurate
// record and avoids a join entirely.
const getTopSellingProducts = async (storeMatch, dateRange) =>
  Sale.aggregate([
    {
      $match: {
        ...storeMatch,
        status: 'completed',
        createdAt: { $gte: dateRange.start, $lte: dateRange.end },
      },
    },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.product',
        productName: { $first: '$items.productName' },
        sku: { $first: '$items.sku' },
        quantitySold: { $sum: '$items.quantity' },
        revenueGenerated: { $sum: '$items.total' },
      },
    },
    { $sort: { quantitySold: -1 } },
    { $limit: 10 },
    {
      $project: {
        _id: 0,
        product: '$_id',
        productName: 1,
        sku: 1,
        quantitySold: 1,
        revenueGenerated: 1,
      },
    },
  ]);

// --------------------------------------------------------------------------
// Monthly sales chart (fixed: last 12 months, independent of ?filter)
// --------------------------------------------------------------------------

const getMonthlySales = async (storeMatch) => {
  const now = new Date();
  const rangeStart = new Date(now.getFullYear(), now.getMonth() - 11, 1);

  const results = await Sale.aggregate([
    { $match: { ...storeMatch, status: 'completed', createdAt: { $gte: rangeStart, $lte: endOfDay(now) } } },
    {
      $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        revenue: { $sum: '$grandTotal' },
        salesCount: { $sum: 1 },
      },
    },
  ]);

  const byKey = new Map(results.map((r) => [`${r._id.year}-${r._id.month}`, r]));

  const months = [];
  for (let i = 11; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
    const match = byKey.get(key);
    months.push({
      month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      revenue: match?.revenue || 0,
      salesCount: match?.salesCount || 0,
    });
  }

  return months;
};

// --------------------------------------------------------------------------
// Today sales chart (fixed: today, hourly, independent of ?filter)
// --------------------------------------------------------------------------

const getTodaySalesChart = async (storeMatch) => {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const results = await Sale.aggregate([
    { $match: { ...storeMatch, status: 'completed', createdAt: { $gte: todayStart, $lte: todayEnd } } },
    {
      $group: {
        _id: { $hour: '$createdAt' },
        revenue: { $sum: '$grandTotal' },
      },
    },
  ]);

  const byHour = new Map(results.map((r) => [r._id, r.revenue]));

  const hours = [];
  for (let hour = 0; hour < 24; hour += 1) {
    hours.push({
      hour: `${String(hour).padStart(2, '0')}:00`,
      revenue: byHour.get(hour) || 0,
    });
  }

  return hours;
};

// --------------------------------------------------------------------------
// Category sales
// --------------------------------------------------------------------------
// Sale items don't snapshot category (only productName/sku), so this looks
// the product back up to resolve its current category. This is acceptable
// for read-only reporting — unlike the Sale module's own write path, the
// dashboard is not required to preserve historical category attribution.
// If the product has since been deleted, its revenue is grouped under
// "Uncategorized" rather than dropped.
const getCategorySales = async (storeMatch, dateRange) =>
  Sale.aggregate([
    {
      $match: {
        ...storeMatch,
        status: 'completed',
        createdAt: { $gte: dateRange.start, $lte: dateRange.end },
      },
    },
    { $unwind: '$items' },
    {
      $lookup: {
        from: 'products',
        localField: 'items.product',
        foreignField: '_id',
        as: 'productDoc',
      },
    },
    { $unwind: { path: '$productDoc', preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: 'categories',
        localField: 'productDoc.category',
        foreignField: '_id',
        as: 'categoryDoc',
      },
    },
    { $unwind: { path: '$categoryDoc', preserveNullAndEmptyArrays: true } },
    {
      $group: {
        _id: { $ifNull: ['$categoryDoc._id', null] },
        categoryName: { $first: { $ifNull: ['$categoryDoc.name', 'Uncategorized'] } },
        revenue: { $sum: '$items.total' },
      },
    },
    { $sort: { revenue: -1 } },
    {
      $project: {
        _id: 0,
        category: '$_id',
        categoryName: 1,
        revenue: 1,
      },
    },
  ]);

// --------------------------------------------------------------------------
// Payment methods / payment status
// --------------------------------------------------------------------------

const getPaymentMethods = async (storeMatch, dateRange) => {
  const results = await Sale.aggregate([
    {
      $match: {
        ...storeMatch,
        status: 'completed',
        createdAt: { $gte: dateRange.start, $lte: dateRange.end },
      },
    },
    {
      $group: {
        _id: '$paymentMethod',
        count: { $sum: 1 },
        revenue: { $sum: '$grandTotal' },
      },
    },
  ]);

  const byMethod = new Map(results.map((r) => [r._id, r]));

  return PAYMENT_METHODS.map((method) => ({
    paymentMethod: method,
    count: byMethod.get(method)?.count || 0,
    revenue: byMethod.get(method)?.revenue || 0,
  }));
};

const getPaymentStatus = async (storeMatch, dateRange) => {
  const results = await Sale.aggregate([
    {
      $match: {
        ...storeMatch,
        status: 'completed',
        createdAt: { $gte: dateRange.start, $lte: dateRange.end },
      },
    },
    {
      $group: {
        _id: '$paymentStatus',
        count: { $sum: 1 },
        revenue: { $sum: '$grandTotal' },
      },
    },
  ]);

  const byStatus = new Map(results.map((r) => [r._id, r]));

  return PAYMENT_STATUSES.reduce((acc, status) => {
    acc[status] = {
      count: byStatus.get(status)?.count || 0,
      revenue: byStatus.get(status)?.revenue || 0,
    };
    return acc;
  }, {});
};

// --------------------------------------------------------------------------
// Store analytics (admin only, SaaS-wide — deliberately ignores storeMatch,
// since comparing stores against each other is meaningless once scoped to
// a single store)
// --------------------------------------------------------------------------

const getStoreAnalytics = async () => {
  const [totalStores, activeStores, storeList, revenueByStore, customersByStore, productsByStore] =
    await Promise.all([
      Store.countDocuments({}),
      Store.countDocuments({ status: 'active' }),
      Store.find({}).populate('owner', 'name email status'),
      Sale.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: '$store', revenue: { $sum: '$grandTotal' }, salesCount: { $sum: 1 } } },
      ]),
      Customer.aggregate([{ $group: { _id: '$store', customersCount: { $sum: 1 } } }]),
      Product.aggregate([{ $group: { _id: '$store', productsCount: { $sum: 1 } } }]),
    ]);

  const revenueMap = new Map(revenueByStore.map((r) => [r._id.toString(), r]));
  const customersMap = new Map(customersByStore.map((c) => [c._id.toString(), c.customersCount]));
  const productsMap = new Map(productsByStore.map((p) => [p._id.toString(), p.productsCount]));

  const merged = storeList.map((store) => {
    const storeId = store._id.toString();
    const revenueEntry = revenueMap.get(storeId);

    return {
      store: store._id,
      storeName: store.name,
      status: store.status,
      owner: store.owner ? { _id: store.owner._id, name: store.owner.name, email: store.owner.email } : null,
      revenue: revenueEntry?.revenue || 0,
      salesCount: revenueEntry?.salesCount || 0,
      customersCount: customersMap.get(storeId) || 0,
      productsCount: productsMap.get(storeId) || 0,
    };
  });

  const topPerformingStores = [...merged].sort((a, b) => b.revenue - a.revenue).slice(0, 10);

  return {
    totalStores,
    activeStores,
    inactiveStores: totalStores - activeStores,
    topPerformingStores,
  };
};

// --------------------------------------------------------------------------
// Orchestrator
// --------------------------------------------------------------------------

export const getDashboardData = async (req) => {
  const storeMatch = buildStoreMatch(req);
  const { filter, startDate, endDate } = req.query;
  const dateRange = getDateRange(filter, startDate, endDate);

  const [
    summary,
    recentSales,
    lowStock,
    topSellingProducts,
    monthlySales,
    todaySales,
    categorySales,
    paymentMethods,
    paymentStatus,
    storeAnalytics,
  ] = await Promise.all([
    getSummary(storeMatch),
    getRecentSales(storeMatch),
    getLowStock(storeMatch),
    getTopSellingProducts(storeMatch, dateRange),
    getMonthlySales(storeMatch),
    getTodaySalesChart(storeMatch),
    getCategorySales(storeMatch, dateRange),
    getPaymentMethods(storeMatch, dateRange),
    getPaymentStatus(storeMatch, dateRange),
    req.user.role === 'admin' ? getStoreAnalytics() : Promise.resolve(null),
  ]);

  return {
    summary,
    recentSales,
    lowStock,
    topSellingProducts,
    monthlySales,
    todaySales,
    categorySales,
    paymentMethods,
    paymentStatus,
    storeAnalytics,
  };
};

export const DASHBOARD_DATE_FILTERS = DATE_FILTERS;