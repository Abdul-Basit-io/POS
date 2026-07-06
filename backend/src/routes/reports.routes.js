import express from 'express';
const router = express.Router();

import { attachStoreScope } from '../middlewares/attachStoreScope.middleware.js';
import { authenticate, checkRole } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';

import {
  salesReportQuerySchema,
  productSalesReportQuerySchema,
  categorySalesReportQuerySchema,
  customerReportQuerySchema,
  inventoryReportQuerySchema,
  lowStockReportQuerySchema,
  dailySalesReportQuerySchema,
  monthlySalesReportQuerySchema,
  yearlySalesReportQuerySchema,
  paymentReportQuerySchema,
  topProductsReportQuerySchema,
  topCustomersReportQuerySchema,
  storeReportQuerySchema,
} from '../validations/reports.validation.js';

import {
  getSalesReport,
  getProductSalesReport,
  getCategorySalesReport,
  getCustomerReport,
  getInventoryReport,
  getLowStockReport,
  getDailySalesReport,
  getMonthlySalesReport,
  getYearlySalesReport,
  getPaymentReport,
  getTopProductsReport,
  getTopCustomersReport,
  getStoreReport,
} from '../controllers/reports.controller.js';

// Reports are read-only analytics — authenticate + role check only, same as
// Dashboard. Store scoping (admin sees everything unless ?store= is given;
// store_owner is always locked to their own store) is resolved inside
// reports.service.js via the Dashboard module's buildStoreMatch.
router.use(authenticate, checkRole(['admin', 'store_owner']), attachStoreScope);

router.get('/sales', validate(salesReportQuerySchema, 'query'), getSalesReport);
router.get('/products', validate(productSalesReportQuerySchema, 'query'), getProductSalesReport);
router.get('/categories', validate(categorySalesReportQuerySchema, 'query'), getCategorySalesReport);
router.get('/customers', validate(customerReportQuerySchema, 'query'), getCustomerReport);
router.get('/inventory', validate(inventoryReportQuerySchema, 'query'), getInventoryReport);
router.get('/low-stock', validate(lowStockReportQuerySchema, 'query'), getLowStockReport);
router.get('/daily-sales', validate(dailySalesReportQuerySchema, 'query'), getDailySalesReport);
router.get('/monthly-sales', validate(monthlySalesReportQuerySchema, 'query'), getMonthlySalesReport);
router.get('/yearly-sales', validate(yearlySalesReportQuerySchema, 'query'), getYearlySalesReport);
router.get('/payments', validate(paymentReportQuerySchema, 'query'), getPaymentReport);
router.get('/top-products', validate(topProductsReportQuerySchema, 'query'), getTopProductsReport);
router.get('/top-customers', validate(topCustomersReportQuerySchema, 'query'), getTopCustomersReport);

// Store Report is admin-only — an extra checkRole guard in front of it,
// stacked on top of the router-wide ['admin', 'store_owner'] check, matches
// the pattern used by store.routes.js for admin-exclusive endpoints.
router.get('/stores', checkRole(['admin']), validate(storeReportQuerySchema, 'query'), getStoreReport);

export default router;