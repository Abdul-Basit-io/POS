import express from 'express';
const router = express.Router();

import { authenticate, checkRole } from '../middlewares/auth.middleware.js';
import { attachStoreScope } from '../middlewares/attachStoreScope.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';

import {
  openingStockSchema,
  adjustmentSchema,
  productIdParamSchema,
  inventoryHistoryQuerySchema,
  lowStockQuerySchema,
} from '../validations/inventory.validation.js';

import {
  getInventoryHistory,
  getProductInventoryHistory,
  getLowStockProducts,
  stockAdjustment,
  openingStock,
} from '../controllers/inventory.controller.js';

// Every inventory route: verify the token, confirm the role, then resolve store scope.
router.use(authenticate, checkRole(['admin', 'store_owner']), attachStoreScope);

router.get('/', validate(inventoryHistoryQuerySchema, 'query'), getInventoryHistory);
router.get('/low-stock', validate(lowStockQuerySchema, 'query'), getLowStockProducts);
router.get(
  '/product/:productId',
  validate(productIdParamSchema, 'params'),
  getProductInventoryHistory
);
router.post('/opening-stock', validate(openingStockSchema), openingStock);
router.post('/adjustment', validate(adjustmentSchema), stockAdjustment);

export default router;