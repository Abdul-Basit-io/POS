import Sale from '../models/sale.model.js';
import Product from '../models/product.model.js';
import Customer from '../models/customer.model.js';
import Store from '../models/store.model.js';
import { buildStoreMatch, getDateRange, DASHBOARD_DATE_FILTERS } from './dashboard.service.js';

const PAYMENT_METHODS = ['cash', 'card', 'bank_transfer', 'mobile_wallet', 'mixed'];

// Hard ceiling on rows returned for a CSV/Excel export. Exports intentionally
// bypass page/limit (the point of exporting is "give me everything that
// matches"), but an unbounded export against a huge dataset would load too
// much into memory at once — this caps it at a safe size.
const MAX_EXPORT_RECORDS = 5000;

// --------------------------------------------------------------------------
// Shared helpers
// --------------------------------------------------------------------------

const escapeRegex = (value = '') => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildPagination = (page = '1', limit = '10') => {
  const pageNumber = Math.max(parseInt(page, 10) || 1, 1);
  const limitNumber = Math.max(parseInt(limit, 10) || 10, 1);
  const skip = (pageNumber - 1) * limitNumber;
  return { pageNumber, limitNumber, skip };
};

const buildSortStage = (sortBy, sortOrder, allowedFields, defaultField, defaultOrder = 'desc') => {
  const field = allowedFields.includes(sortBy) ? sortBy : defaultField;
  const order = sortOrder || defaultOrder;
  return { [field]: order === 'asc' ? 1 : -1 };
};

const buildPaginationMeta = (pageNumber, limitNumber, totalRecords) => ({
  currentPage: pageNumber,
  totalPages: Math.ceil(totalRecords / limitNumber) || 1,
  totalRecords,
});

/**
 * Every report's date filter is optional by design: with no `filter` and no
 * startDate/endDate, a report returns full history rather than silently
 * defaulting to a short window. This differs from the Dashboard, where a
 * default window keeps the quick-glance widgets from ever looking empty —
 * a Report is a deliberate query, so "no filter" should mean "everything".
 */
const resolveDateRange = (query) => {
  const { filter, startDate, endDate } = query;
  if (!filter && !startDate && !endDate) return null;
  return getDateRange(filter, startDate, endDate);
};

/**
 * Runs an aggregation with a $facet stage that returns a page of sorted
 * results alongside a total count in one round trip. When `isExport` is
 * true, pagination is bypassed in favor of the full matching set, capped at
 * MAX_EXPORT_RECORDS.
 */
const runPaginatedAggregation = async (Model, basePipeline, { sortStage, skip, limit, isExport }) => {
  const dataPipeline = isExport
    ? [{ $sort: sortStage }, { $limit: MAX_EXPORT_RECORDS }]
    : [{ $sort: sortStage }, { $skip: skip }, { $limit: limit }];

  const [result] = await Model.aggregate([
    ...basePipeline,
    {
      $facet: {
        data: dataPipeline,
        totalCount: [{ $count: 'count' }],
      },
    },
  ]);

  return {
    data: result?.data || [],
    totalRecords: result?.totalCount?.[0]?.count || 0,
  };
};

const isExportRequest = (req) => Boolean(req.query.export);

// --------------------------------------------------------------------------
// 1. Sales Report
// --------------------------------------------------------------------------

export const getSalesReport = async (req) => {
  const storeMatch = buildStoreMatch(req);
  const dateRange = resolveDateRange(req.query);
  const { search, page, limit, sortBy, sortOrder } = req.query;
  const isExport = isExportRequest(req);
  const { pageNumber, limitNumber, skip } = buildPagination(page, limit);

  const matchStage = {
    ...storeMatch,
    ...(dateRange ? { createdAt: { $gte: dateRange.start, $lte: dateRange.end } } : {}),
  };

  const basePipeline = [
    { $match: matchStage },
    { $lookup: { from: 'customers', localField: 'customer', foreignField: '_id', as: 'customerDoc' } },
    { $unwind: { path: '$customerDoc', preserveNullAndEmptyArrays: true } },
    { $lookup: { from: 'users', localField: 'createdBy', foreignField: '_id', as: 'cashierDoc' } },
    { $unwind: { path: '$cashierDoc', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 1,
        invoiceNumber: 1,
        customerName: { $ifNull: ['$customerDoc.name', 'Walk-in Customer'] },
        customerPhone: { $ifNull: ['$customerDoc.phone', ''] },
        itemsSold: { $map: { input: '$items', as: 'item', in: '$$item.productName' } },
        quantity: { $sum: '$items.quantity' },
        subtotal: 1,
        discount: 1,
        tax: 1,
        grandTotal: 1,
        paymentMethod: 1,
        paymentStatus: 1,
        status: 1,
        cashierName: { $ifNull: ['$cashierDoc.name', ''] },
        createdAt: 1,
      },
    },
    ...(search
      ? [
          {
            $match: {
              $or: [
                { invoiceNumber: { $regex: escapeRegex(search), $options: 'i' } },
                { customerName: { $regex: escapeRegex(search), $options: 'i' } },
                { customerPhone: { $regex: escapeRegex(search), $options: 'i' } },
              ],
            },
          },
        ]
      : []),
  ];

  const sortStage = buildSortStage(sortBy, sortOrder, ['createdAt', 'grandTotal', 'invoiceNumber'], 'createdAt');

  const { data, totalRecords } = await runPaginatedAggregation(Sale, basePipeline, {
    sortStage,
    skip,
    limit: limitNumber,
    isExport,
  });

  return { data, pagination: buildPaginationMeta(pageNumber, limitNumber, totalRecords) };
};

export const SALES_REPORT_COLUMNS = [
  { key: 'invoiceNumber', label: 'Invoice Number' },
  { key: 'customerName', label: 'Customer' },
  { key: 'customerPhone', label: 'Phone' },
  { key: 'itemsSold', label: 'Items Sold' },
  { key: 'quantity', label: 'Quantity' },
  { key: 'subtotal', label: 'Subtotal' },
  { key: 'discount', label: 'Discount' },
  { key: 'tax', label: 'Tax' },
  { key: 'grandTotal', label: 'Grand Total' },
  { key: 'paymentMethod', label: 'Payment Method' },
  { key: 'paymentStatus', label: 'Payment Status' },
  { key: 'cashierName', label: 'Cashier' },
  { key: 'createdAt', label: 'Created Date' },
];

// --------------------------------------------------------------------------
// 2. Product Sales Report
// --------------------------------------------------------------------------

export const getProductSalesReport = async (req) => {
  const storeMatch = buildStoreMatch(req);
  const dateRange = resolveDateRange(req.query);
  const { search, page, limit, sortBy, sortOrder } = req.query;
  const isExport = isExportRequest(req);
  const { pageNumber, limitNumber, skip } = buildPagination(page, limit);

  const matchStage = {
    ...storeMatch,
    status: 'completed',
    ...(dateRange ? { createdAt: { $gte: dateRange.start, $lte: dateRange.end } } : {}),
  };

  const basePipeline = [
    { $match: matchStage },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.product',
        productName: { $first: '$items.productName' },
        sku: { $first: '$items.sku' },
        quantitySold: { $sum: '$items.quantity' },
        revenue: { $sum: '$items.total' },
      },
    },
    { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'productDoc' } },
    { $unwind: { path: '$productDoc', preserveNullAndEmptyArrays: true } },
    { $lookup: { from: 'categories', localField: 'productDoc.category', foreignField: '_id', as: 'categoryDoc' } },
    { $unwind: { path: '$categoryDoc', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        product: '$_id',
        productName: 1,
        sku: 1,
        category: { $ifNull: ['$categoryDoc.name', 'Uncategorized'] },
        quantitySold: 1,
        revenue: 1,
        averageSellingPrice: {
          $cond: [{ $eq: ['$quantitySold', 0] }, 0, { $round: [{ $divide: ['$revenue', '$quantitySold'] }, 2] }],
        },
        currentStock: { $ifNull: ['$productDoc.currentStock', 0] },
      },
    },
    ...(search
      ? [
          {
            $match: {
              $or: [
                { productName: { $regex: escapeRegex(search), $options: 'i' } },
                { sku: { $regex: escapeRegex(search), $options: 'i' } },
              ],
            },
          },
        ]
      : []),
  ];

  const sortStage = buildSortStage(
    sortBy,
    sortOrder,
    ['quantitySold', 'revenue', 'currentStock', 'productName'],
    'revenue'
  );

  const { data, totalRecords } = await runPaginatedAggregation(Sale, basePipeline, {
    sortStage,
    skip,
    limit: limitNumber,
    isExport,
  });

  return { data, pagination: buildPaginationMeta(pageNumber, limitNumber, totalRecords) };
};

export const PRODUCT_SALES_REPORT_COLUMNS = [
  { key: 'productName', label: 'Product' },
  { key: 'sku', label: 'SKU' },
  { key: 'category', label: 'Category' },
  { key: 'quantitySold', label: 'Quantity Sold' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'averageSellingPrice', label: 'Average Selling Price' },
  { key: 'currentStock', label: 'Current Stock' },
];

// --------------------------------------------------------------------------
// 3. Category Sales Report
// --------------------------------------------------------------------------

export const getCategorySalesReport = async (req) => {
  const storeMatch = buildStoreMatch(req);
  const dateRange = resolveDateRange(req.query);
  const { search, page, limit, sortBy, sortOrder } = req.query;
  const isExport = isExportRequest(req);
  const { pageNumber, limitNumber, skip } = buildPagination(page, limit);

  const matchStage = {
    ...storeMatch,
    status: 'completed',
    ...(dateRange ? { createdAt: { $gte: dateRange.start, $lte: dateRange.end } } : {}),
  };

  const basePipeline = [
    { $match: matchStage },
    { $unwind: '$items' },
    { $lookup: { from: 'products', localField: 'items.product', foreignField: '_id', as: 'productDoc' } },
    { $unwind: { path: '$productDoc', preserveNullAndEmptyArrays: true } },
    { $lookup: { from: 'categories', localField: 'productDoc.category', foreignField: '_id', as: 'categoryDoc' } },
    { $unwind: { path: '$categoryDoc', preserveNullAndEmptyArrays: true } },
    {
      $group: {
        _id: { $ifNull: ['$categoryDoc._id', null] },
        categoryName: { $first: { $ifNull: ['$categoryDoc.name', 'Uncategorized'] } },
        products: { $addToSet: '$productDoc._id' },
        revenue: { $sum: '$items.total' },
        totalQuantity: { $sum: '$items.quantity' },
      },
    },
    {
      $project: {
        _id: 0,
        category: '$_id',
        categoryName: 1,
        productsSold: { $size: '$products' },
        revenue: 1,
        totalQuantity: 1,
      },
    },
    ...(search ? [{ $match: { categoryName: { $regex: escapeRegex(search), $options: 'i' } } }] : []),
  ];

  const sortStage = buildSortStage(sortBy, sortOrder, ['revenue', 'totalQuantity', 'categoryName'], 'revenue');

  const { data, totalRecords } = await runPaginatedAggregation(Sale, basePipeline, {
    sortStage,
    skip,
    limit: limitNumber,
    isExport,
  });

  return { data, pagination: buildPaginationMeta(pageNumber, limitNumber, totalRecords) };
};

export const CATEGORY_SALES_REPORT_COLUMNS = [
  { key: 'categoryName', label: 'Category' },
  { key: 'productsSold', label: 'Products Sold' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'totalQuantity', label: 'Total Quantity' },
];

// --------------------------------------------------------------------------
// 4. Customer Report
// --------------------------------------------------------------------------

export const getCustomerReport = async (req) => {
  const storeMatch = buildStoreMatch(req);
  const dateRange = resolveDateRange(req.query);
  const { search, page, limit, sortBy, sortOrder } = req.query;
  const isExport = isExportRequest(req);
  const { pageNumber, limitNumber, skip } = buildPagination(page, limit);

  const matchStage = {
    ...storeMatch,
    status: 'completed',
    customer: { $ne: null },
    ...(dateRange ? { createdAt: { $gte: dateRange.start, $lte: dateRange.end } } : {}),
  };

  const basePipeline = [
    { $match: matchStage },
    {
      $group: {
        _id: '$customer',
        totalPurchases: { $sum: '$grandTotal' },
        totalOrders: { $sum: 1 },
        lastPurchaseDate: { $max: '$createdAt' },
      },
    },
    { $lookup: { from: 'customers', localField: '_id', foreignField: '_id', as: 'customerDoc' } },
    { $unwind: '$customerDoc' }, // inner join — drops orphaned refs to a deleted customer
    {
      $project: {
        _id: 0,
        customer: '$_id',
        customerName: '$customerDoc.name',
        phone: '$customerDoc.phone',
        totalPurchases: 1,
        totalOrders: 1,
        averageOrderValue: { $round: [{ $divide: ['$totalPurchases', '$totalOrders'] }, 2] },
        lastPurchaseDate: 1,
      },
    },
    ...(search
      ? [
          {
            $match: {
              $or: [
                { customerName: { $regex: escapeRegex(search), $options: 'i' } },
                { phone: { $regex: escapeRegex(search), $options: 'i' } },
              ],
            },
          },
        ]
      : []),
  ];

  const sortStage = buildSortStage(
    sortBy,
    sortOrder,
    ['totalPurchases', 'totalOrders', 'lastPurchaseDate', 'customerName'],
    'totalPurchases'
  );

  const { data, totalRecords } = await runPaginatedAggregation(Sale, basePipeline, {
    sortStage,
    skip,
    limit: limitNumber,
    isExport,
  });

  return { data, pagination: buildPaginationMeta(pageNumber, limitNumber, totalRecords) };
};

export const CUSTOMER_REPORT_COLUMNS = [
  { key: 'customerName', label: 'Customer' },
  { key: 'phone', label: 'Phone' },
  { key: 'totalPurchases', label: 'Total Purchases' },
  { key: 'totalOrders', label: 'Total Orders' },
  { key: 'averageOrderValue', label: 'Average Order Value' },
  { key: 'lastPurchaseDate', label: 'Last Purchase Date' },
];

// --------------------------------------------------------------------------
// 5. Inventory Report / 6. Low Stock Report
// --------------------------------------------------------------------------
// Both are current-state snapshots of Product, not historical transactions —
// date filters intentionally do not apply here (there is no meaningful
// "inventory value as of last month" without a stock-history ledger, which
// is out of scope for this report).
//
// "Inventory Value" is treated as the stock's value at cost (same basis as
// "Purchase Value"); "Selling Value" is the same stock priced at salePrice.
// Both are reported explicitly since callers may want either the cost-basis
// figure or the sell-through potential.

const buildInventoryPipeline = (storeMatch, search, extraMatch = {}) => [
  {
    $match: {
      ...storeMatch,
      ...extraMatch,
      ...(search
        ? { $or: [{ name: { $regex: escapeRegex(search), $options: 'i' } }, { sku: { $regex: escapeRegex(search), $options: 'i' } }] }
        : {}),
    },
  },
  { $lookup: { from: 'categories', localField: 'category', foreignField: '_id', as: 'categoryDoc' } },
  { $unwind: { path: '$categoryDoc', preserveNullAndEmptyArrays: true } },
  {
    $project: {
      _id: 0,
      product: '$_id',
      productName: '$name',
      sku: 1,
      category: { $ifNull: ['$categoryDoc.name', 'Uncategorized'] },
      currentStock: 1,
      minimumStock: 1,
      status: 1,
      purchaseValue: { $round: [{ $multiply: ['$currentStock', '$purchasePrice'] }, 2] },
      sellingValue: { $round: [{ $multiply: ['$currentStock', '$salePrice'] }, 2] },
      inventoryValue: { $round: [{ $multiply: ['$currentStock', '$purchasePrice'] }, 2] },
    },
  },
];

export const getInventoryReport = async (req) => {
  const storeMatch = buildStoreMatch(req);
  const { search, page, limit, sortBy, sortOrder } = req.query;
  const isExport = isExportRequest(req);
  const { pageNumber, limitNumber, skip } = buildPagination(page, limit);

  const basePipeline = buildInventoryPipeline(storeMatch, search);
  const sortStage = buildSortStage(
    sortBy,
    sortOrder,
    ['currentStock', 'inventoryValue', 'sellingValue', 'productName'],
    'productName',
    'asc'
  );

  const { data, totalRecords } = await runPaginatedAggregation(Product, basePipeline, {
    sortStage,
    skip,
    limit: limitNumber,
    isExport,
  });

  return { data, pagination: buildPaginationMeta(pageNumber, limitNumber, totalRecords) };
};

export const INVENTORY_REPORT_COLUMNS = [
  { key: 'productName', label: 'Product' },
  { key: 'currentStock', label: 'Current Stock' },
  { key: 'minimumStock', label: 'Minimum Stock' },
  { key: 'status', label: 'Status' },
  { key: 'inventoryValue', label: 'Inventory Value' },
  { key: 'purchaseValue', label: 'Purchase Value' },
  { key: 'sellingValue', label: 'Selling Value' },
];

export const getLowStockReport = async (req) => {
  const storeMatch = buildStoreMatch(req);
  const { search, page, limit, sortBy, sortOrder } = req.query;
  const isExport = isExportRequest(req);
  const { pageNumber, limitNumber, skip } = buildPagination(page, limit);

  const basePipeline = buildInventoryPipeline(storeMatch, search, {
    $expr: { $lte: ['$currentStock', '$minimumStock'] },
  });

  const sortStage = buildSortStage(sortBy, sortOrder, ['currentStock', 'productName'], 'currentStock', 'asc');

  const { data, totalRecords } = await runPaginatedAggregation(Product, basePipeline, {
    sortStage,
    skip,
    limit: limitNumber,
    isExport,
  });

  return { data, pagination: buildPaginationMeta(pageNumber, limitNumber, totalRecords) };
};

export const LOW_STOCK_REPORT_COLUMNS = INVENTORY_REPORT_COLUMNS;

// --------------------------------------------------------------------------
// 7-9. Daily / Monthly / Yearly Sales Reports
// --------------------------------------------------------------------------

const buildTimeSeriesReport = async (req, dateFormat, keyName) => {
  const storeMatch = buildStoreMatch(req);
  const dateRange = resolveDateRange(req.query);
  const { page, limit, sortBy, sortOrder } = req.query;
  const isExport = isExportRequest(req);
  const { pageNumber, limitNumber, skip } = buildPagination(page, limit);

  const matchStage = {
    ...storeMatch,
    status: 'completed',
    ...(dateRange ? { createdAt: { $gte: dateRange.start, $lte: dateRange.end } } : {}),
  };

  const basePipeline = [
    { $match: matchStage },
    {
      $group: {
        _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
        revenue: { $sum: '$grandTotal' },
        salesCount: { $sum: 1 },
      },
    },
    {
      $project: {
        _id: 0,
        [keyName]: '$_id',
        revenue: 1,
        salesCount: 1,
      },
    },
  ];

  // Chronological order reads more naturally for a time series than the
  // rest of the app's "newest first" default.
  const sortStage = buildSortStage(sortBy, sortOrder, ['revenue', 'salesCount', keyName], keyName, 'asc');

  const { data, totalRecords } = await runPaginatedAggregation(Sale, basePipeline, {
    sortStage,
    skip,
    limit: limitNumber,
    isExport,
  });

  return { data, pagination: buildPaginationMeta(pageNumber, limitNumber, totalRecords) };
};

export const getDailySalesReport = (req) => buildTimeSeriesReport(req, '%Y-%m-%d', 'date');
export const getMonthlySalesReport = (req) => buildTimeSeriesReport(req, '%Y-%m', 'month');
export const getYearlySalesReport = (req) => buildTimeSeriesReport(req, '%Y', 'year');

export const DAILY_SALES_REPORT_COLUMNS = [
  { key: 'date', label: 'Date' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'salesCount', label: 'Sales Count' },
];
export const MONTHLY_SALES_REPORT_COLUMNS = [
  { key: 'month', label: 'Month' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'salesCount', label: 'Sales Count' },
];
export const YEARLY_SALES_REPORT_COLUMNS = [
  { key: 'year', label: 'Year' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'salesCount', label: 'Sales Count' },
];

// --------------------------------------------------------------------------
// 10. Payment Report
// --------------------------------------------------------------------------
// Always exactly 5 rows (one per payment method) — not worth a $facet
// pagination round trip, so this aggregates directly and fills any missing
// method with a zeroed row.

export const getPaymentReport = async (req) => {
  const storeMatch = buildStoreMatch(req);
  const dateRange = resolveDateRange(req.query);
  const { sortBy, sortOrder } = req.query;

  const matchStage = {
    ...storeMatch,
    status: 'completed',
    ...(dateRange ? { createdAt: { $gte: dateRange.start, $lte: dateRange.end } } : {}),
  };

  const results = await Sale.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$paymentMethod',
        transactionCount: { $sum: 1 },
        revenue: { $sum: '$grandTotal' },
      },
    },
  ]);

  const byMethod = new Map(results.map((r) => [r._id, r]));

  let data = PAYMENT_METHODS.map((method) => ({
    paymentMethod: method,
    transactionCount: byMethod.get(method)?.transactionCount || 0,
    revenue: byMethod.get(method)?.revenue || 0,
  }));

  if (['transactionCount', 'revenue'].includes(sortBy)) {
    const direction = sortOrder === 'asc' ? 1 : -1;
    data = [...data].sort((a, b) => (a[sortBy] - b[sortBy]) * direction);
  }

  return { data, pagination: buildPaginationMeta(1, data.length, data.length) };
};

export const PAYMENT_REPORT_COLUMNS = [
  { key: 'paymentMethod', label: 'Payment Method' },
  { key: 'transactionCount', label: 'Transaction Count' },
  { key: 'revenue', label: 'Revenue' },
];

// --------------------------------------------------------------------------
// 11. Top Selling Products Report (fixed top 20)
// --------------------------------------------------------------------------

export const getTopProductsReport = async (req) => {
  const storeMatch = buildStoreMatch(req);
  const dateRange = resolveDateRange(req.query);
  const { sortBy } = req.query;

  const matchStage = {
    ...storeMatch,
    status: 'completed',
    ...(dateRange ? { createdAt: { $gte: dateRange.start, $lte: dateRange.end } } : {}),
  };

  const metric = sortBy === 'revenue' ? 'revenue' : 'quantitySold';

  const basePipeline = [
    { $match: matchStage },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.product',
        productName: { $first: '$items.productName' },
        sku: { $first: '$items.sku' },
        quantitySold: { $sum: '$items.quantity' },
        revenue: { $sum: '$items.total' },
      },
    },
    {
      $project: {
        _id: 0,
        product: '$_id',
        productName: 1,
        sku: 1,
        quantitySold: 1,
        revenue: 1,
      },
    },
  ];

  const { data, totalRecords } = await runPaginatedAggregation(Sale, basePipeline, {
    sortStage: { [metric]: -1 },
    skip: 0,
    limit: 20,
    isExport: false,
  });

  return { data, pagination: buildPaginationMeta(1, 20, totalRecords) };
};

export const TOP_PRODUCTS_REPORT_COLUMNS = [
  { key: 'productName', label: 'Product' },
  { key: 'sku', label: 'SKU' },
  { key: 'quantitySold', label: 'Quantity Sold' },
  { key: 'revenue', label: 'Revenue' },
];

// --------------------------------------------------------------------------
// 12. Top Customers Report (fixed top 20, by total spending)
// --------------------------------------------------------------------------

export const getTopCustomersReport = async (req) => {
  const storeMatch = buildStoreMatch(req);
  const dateRange = resolveDateRange(req.query);

  const matchStage = {
    ...storeMatch,
    status: 'completed',
    customer: { $ne: null },
    ...(dateRange ? { createdAt: { $gte: dateRange.start, $lte: dateRange.end } } : {}),
  };

  const basePipeline = [
    { $match: matchStage },
    {
      $group: {
        _id: '$customer',
        totalSpending: { $sum: '$grandTotal' },
        totalOrders: { $sum: 1 },
      },
    },
    { $lookup: { from: 'customers', localField: '_id', foreignField: '_id', as: 'customerDoc' } },
    { $unwind: '$customerDoc' },
    {
      $project: {
        _id: 0,
        customer: '$_id',
        customerName: '$customerDoc.name',
        phone: '$customerDoc.phone',
        totalSpending: 1,
        totalOrders: 1,
      },
    },
  ];

  const { data, totalRecords } = await runPaginatedAggregation(Sale, basePipeline, {
    sortStage: { totalSpending: -1 },
    skip: 0,
    limit: 20,
    isExport: false,
  });

  return { data, pagination: buildPaginationMeta(1, 20, totalRecords) };
};

export const TOP_CUSTOMERS_REPORT_COLUMNS = [
  { key: 'customerName', label: 'Customer' },
  { key: 'phone', label: 'Phone' },
  { key: 'totalSpending', label: 'Total Spending' },
  { key: 'totalOrders', label: 'Total Orders' },
];

// --------------------------------------------------------------------------
// 13. Store Report (admin only)
// --------------------------------------------------------------------------
// Enforced admin-only at the controller/route layer, matching the existing
// pattern (store.routes.js gates the whole router with checkRole(['admin'])).
// productsCount/customersCount are present-day totals; revenue/salesCount
// respect the date filter, same split used by the Dashboard's storeAnalytics.

export const getStoreReport = async (req) => {
  const dateRange = resolveDateRange(req.query);
  const { search, page, limit, sortBy, sortOrder } = req.query;
  const { pageNumber, limitNumber, skip } = buildPagination(page, limit);

  const [storeList, revenueByStore, customersByStore, productsByStore] = await Promise.all([
    Store.find(search ? { name: { $regex: escapeRegex(search), $options: 'i' } } : {}).populate(
      'owner',
      'name email status'
    ),
    Sale.aggregate([
      {
        $match: {
          status: 'completed',
          ...(dateRange ? { createdAt: { $gte: dateRange.start, $lte: dateRange.end } } : {}),
        },
      },
      { $group: { _id: '$store', revenue: { $sum: '$grandTotal' }, salesCount: { $sum: 1 } } },
    ]),
    Customer.aggregate([{ $group: { _id: '$store', customersCount: { $sum: 1 } } }]),
    Product.aggregate([{ $group: { _id: '$store', productsCount: { $sum: 1 } } }]),
  ]);

  const revenueMap = new Map(revenueByStore.map((r) => [r._id.toString(), r]));
  const customersMap = new Map(customersByStore.map((c) => [c._id.toString(), c.customersCount]));
  const productsMap = new Map(productsByStore.map((p) => [p._id.toString(), p.productsCount]));

  let rows = storeList.map((store) => {
    const storeId = store._id.toString();
    const revenueEntry = revenueMap.get(storeId);

    return {
      store: store._id,
      storeName: store.name,
      productsCount: productsMap.get(storeId) || 0,
      customersCount: customersMap.get(storeId) || 0,
      salesCount: revenueEntry?.salesCount || 0,
      revenue: revenueEntry?.revenue || 0,
      ownerName: store.owner?.name || '',
      ownerEmail: store.owner?.email || '',
    };
  });

  const allowedSortFields = ['storeName', 'productsCount', 'customersCount', 'salesCount', 'revenue'];
  const field = allowedSortFields.includes(sortBy) ? sortBy : 'revenue';
  const direction = sortOrder === 'asc' ? 1 : -1;
  rows = rows.sort((a, b) => {
    if (typeof a[field] === 'string') return a[field].localeCompare(b[field]) * direction;
    return (a[field] - b[field]) * direction;
  });

  const totalRecords = rows.length;
  const isExport = isExportRequest(req);
  const data = isExport ? rows.slice(0, MAX_EXPORT_RECORDS) : rows.slice(skip, skip + limitNumber);

  return { data, pagination: buildPaginationMeta(pageNumber, limitNumber, totalRecords) };
};

export const STORE_REPORT_COLUMNS = [
  { key: 'storeName', label: 'Store Name' },
  { key: 'productsCount', label: 'Products' },
  { key: 'customersCount', label: 'Customers' },
  { key: 'salesCount', label: 'Sales' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'ownerName', label: 'Store Owner' },
  { key: 'ownerEmail', label: 'Owner Email' },
];

export const REPORTS_DATE_FILTERS = DASHBOARD_DATE_FILTERS;