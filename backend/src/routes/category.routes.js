import express from 'express';

const router = express.Router();

import { authenticate, checkRole } from '../middlewares/auth.middleware.js';
import { attachStoreScope } from '../middlewares/attachStoreScope.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';

import {
  createCategorySchema,
  updateCategorySchema,
  categoryIdParamSchema,
  getCategoriesQuerySchema,
} from '../validations/category.validation.js';

import {
  createCategory,
  updateCategory,
  deleteCategory,
  getCategory,
  getCategories,
} from '../controllers/category.controller.js';

// Every category route: verify the token, confirm the role, then resolve store scope.
router.use(authenticate, checkRole(['admin', 'store_owner']), attachStoreScope);

router.post('/', validate(createCategorySchema), createCategory);
router.get('/', validate(getCategoriesQuerySchema, 'query'), getCategories);
router.get('/:id', validate(categoryIdParamSchema, 'params'), getCategory);
router.patch(
  '/:id',
  validate(categoryIdParamSchema, 'params'),
  validate(updateCategorySchema),
  updateCategory
);
router.delete('/:id', validate(categoryIdParamSchema, 'params'), deleteCategory);

export default router;