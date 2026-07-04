import * as reportsService from '../services/reports.service.js';
import { sendReportResponse } from '../utils/reportExport.js';

/**
 * Wraps a (service function, columns, filename, message) triple into a
 * thin Express handler. Every report follows the exact same shape —
 * call the service, hand the result to sendReportResponse — so this factory
 * avoids repeating that boilerplate 13 times.
 */
const createReportHandler = (serviceFn, columns, filename, message) => async (req, res) => {
  try {
    const { data, pagination } = await serviceFn(req);

    return sendReportResponse(req, res, {
      message,
      data,
      pagination,
      columns,
      filename,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error(`${filename} report error:`, error);
    return res.status(500).json({ message: 'Something went wrong while generating the report.' });
  }
};

export const getSalesReport = createReportHandler(
  reportsService.getSalesReport,
  reportsService.SALES_REPORT_COLUMNS,
  'sales-report',
  'Sales report generated successfully'
);

export const getProductSalesReport = createReportHandler(
  reportsService.getProductSalesReport,
  reportsService.PRODUCT_SALES_REPORT_COLUMNS,
  'product-sales-report',
  'Product sales report generated successfully'
);

export const getCategorySalesReport = createReportHandler(
  reportsService.getCategorySalesReport,
  reportsService.CATEGORY_SALES_REPORT_COLUMNS,
  'category-sales-report',
  'Category sales report generated successfully'
);

export const getCustomerReport = createReportHandler(
  reportsService.getCustomerReport,
  reportsService.CUSTOMER_REPORT_COLUMNS,
  'customer-report',
  'Customer report generated successfully'
);

export const getInventoryReport = createReportHandler(
  reportsService.getInventoryReport,
  reportsService.INVENTORY_REPORT_COLUMNS,
  'inventory-report',
  'Inventory report generated successfully'
);

export const getLowStockReport = createReportHandler(
  reportsService.getLowStockReport,
  reportsService.LOW_STOCK_REPORT_COLUMNS,
  'low-stock-report',
  'Low stock report generated successfully'
);

export const getDailySalesReport = createReportHandler(
  reportsService.getDailySalesReport,
  reportsService.DAILY_SALES_REPORT_COLUMNS,
  'daily-sales-report',
  'Daily sales report generated successfully'
);

export const getMonthlySalesReport = createReportHandler(
  reportsService.getMonthlySalesReport,
  reportsService.MONTHLY_SALES_REPORT_COLUMNS,
  'monthly-sales-report',
  'Monthly sales report generated successfully'
);

export const getYearlySalesReport = createReportHandler(
  reportsService.getYearlySalesReport,
  reportsService.YEARLY_SALES_REPORT_COLUMNS,
  'yearly-sales-report',
  'Yearly sales report generated successfully'
);

export const getPaymentReport = createReportHandler(
  reportsService.getPaymentReport,
  reportsService.PAYMENT_REPORT_COLUMNS,
  'payment-report',
  'Payment report generated successfully'
);

export const getTopProductsReport = createReportHandler(
  reportsService.getTopProductsReport,
  reportsService.TOP_PRODUCTS_REPORT_COLUMNS,
  'top-products-report',
  'Top selling products report generated successfully'
);

export const getTopCustomersReport = createReportHandler(
  reportsService.getTopCustomersReport,
  reportsService.TOP_CUSTOMERS_REPORT_COLUMNS,
  'top-customers-report',
  'Top customers report generated successfully'
);

// Store Report is admin-only. checkRole(['admin']) is also applied at the
// route layer for this single endpoint (see reports.routes.js) — this
// in-controller check is a second line of defense, matching the belt-and-
// suspenders pattern used elsewhere in the project (e.g. Sale/Product
// ownership assertions backing up route-level role checks).
export const getStoreReport = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only admins can access the store report.' });
  }

  try {
    const { data, pagination } = await reportsService.getStoreReport(req);

    return sendReportResponse(req, res, {
      message: 'Store report generated successfully',
      data,
      pagination,
      columns: reportsService.STORE_REPORT_COLUMNS,
      filename: 'store-report',
    });
  } catch (error) {
    console.error('store report error:', error);
    return res.status(500).json({ message: 'Something went wrong while generating the report.' });
  }
};