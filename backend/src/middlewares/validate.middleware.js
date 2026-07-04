// Generic, reusable Zod validation middleware.
// Usage: router.post('/', validate(createCategorySchema), createCategory)
//        router.get('/:id', validate(idParamSchema, 'params'), getCategory)
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));

    return res.status(400).json({
      message: 'Validation failed.',
      errors,
    });
  }

  if (source === 'query') {
    // In Express 5, req.query is a getter-only property computed from the URL —
    // it cannot be reassigned directly. Mutate the existing object in place instead.
    Object.keys(req.query).forEach((key) => delete req.query[key]);
    Object.assign(req.query, result.data);
  } else {
    // req.body and req.params are plain writable objects — safe to replace outright.
    req[source] = result.data;
  }

  next();
};