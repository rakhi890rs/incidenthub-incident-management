// Checks the request against Zod schemas and stores the clean result in
// req.validated. Zod drops unknown fields, so sending {"role": "Admin"} or
// {"status": "Resolved"} where it isn't expected has no effect.
export function validate(schemas) {
  return (req, res, next) => {
    const validated = {};
    const errors = [];

    for (const [part, schema] of Object.entries(schemas)) {
      const result = schema.safeParse(req[part] ?? {});
      if (result.success) {
        validated[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          errors.push({ field: issue.path.join('.') || part, message: issue.message });
        }
      }
    }

    if (errors.length > 0) {
      res.status(400).json({ success: false, message: errors[0].message, errors });
      return;
    }

    req.validated = validated;
    next();
  };
}
