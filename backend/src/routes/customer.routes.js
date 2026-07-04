import express from 'express';
const router = express.Router();

import { authenticate, checkRole } from '../middlewares/auth.middleware.js';
import { attachStoreScope } from '../middlewares/attachStoreScope.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';

import {
  createCustomerSchema,
  quickCreateCustomerSchema,
  updateCustomerSchema,
  customerIdParamSchema,
  getCustomersQuerySchema,
  searchCustomersQuerySchema,
} from '../validations/customer.validation.js';

import {
  createCustomer,
  quickCreateCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomer,
  getCustomers,
  searchCustomers,
} from '../controllers/customer.controller.js';

// Every customer route: verify the token, confirm the role, then resolve store scope.
router.use(authenticate, checkRole(['admin', 'store_owner']), attachStoreScope);

// Fixed-path routes MUST come before '/:id', or Express will treat
// "search" / "quick-create" as an :id value instead.
router.get('/search', validate(searchCustomersQuerySchema, 'query'), searchCustomers);
router.post('/quick-create', validate(quickCreateCustomerSchema), quickCreateCustomer);

router.post('/', validate(createCustomerSchema), createCustomer);
router.get('/', validate(getCustomersQuerySchema, 'query'), getCustomers);
router.get('/:id', validate(customerIdParamSchema, 'params'), getCustomer);
router.patch(
  '/:id',
  validate(customerIdParamSchema, 'params'),
  validate(updateCustomerSchema),
  updateCustomer
);
router.delete('/:id', validate(customerIdParamSchema, 'params'), deleteCustomer);

export default router;