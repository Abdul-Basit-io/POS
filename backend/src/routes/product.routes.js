import express from 'express';
const router = express.Router();

import { authenticate, checkRole } from '../middlewares/auth.middleware.js';
import { attachStoreScope } from '../middlewares/attachStoreScope.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';

import {
  createProductSchema,
  updateProductSchema,
  productIdParamSchema,
  getProductsQuerySchema,
} from '../validations/product.validation.js';

import {
  createProduct,
  updateProduct,
  deleteProduct,
  getProduct,
  getProducts,
} from '../controllers/product.controller.js';

// Every product route: verify the token, confirm the role, then resolve store scope.
router.use(authenticate, checkRole(['admin', 'store_owner']), attachStoreScope);

router.post('/', validate(createProductSchema), createProduct);
router.get('/', validate(getProductsQuerySchema, 'query'), getProducts);
router.get('/:id', validate(productIdParamSchema, 'params'), getProduct);
router.patch(
  '/:id',
  validate(productIdParamSchema, 'params'),
  validate(updateProductSchema),
  updateProduct
);
router.delete('/:id', validate(productIdParamSchema, 'params'), deleteProduct);

export default router;