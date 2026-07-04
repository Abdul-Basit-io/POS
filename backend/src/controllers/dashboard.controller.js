import * as dashboardService from '../services/dashboard.service.js';

// @desc    Get the full dashboard payload (summary cards, charts, tables).
//          Read-only — no mutations happen anywhere in this module.
// @route   GET /dashboard
// @access  admin, store_owner (own store only)
export const getDashboard = async (req, res) => {
  try {
    const dashboard = await dashboardService.getDashboardData(req);

    return res.status(200).json({
      message: 'Dashboard data fetched successfully.',
      ...dashboard,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    console.error('getDashboard error:', error);
    return res.status(500).json({ message: 'Something went wrong while fetching dashboard data.' });
  }
};