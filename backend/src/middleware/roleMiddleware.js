function roleMiddleware(allowedRoles = []) {
  const list = Array.isArray(allowedRoles)
    ? allowedRoles
    : allowedRoles
      ? [allowedRoles]
      : [];
  const allowed = list.map((r) => String(r).toUpperCase());

  return (req, res, next) => {
    const userRole = String(
      req.user?.role || req.user?.role_name || req.user?.role_code || ""
    ).toUpperCase();

    if (!allowed.length || !allowed.includes(userRole)) {
      return res.status(403).json({
        status: "error",
        message: "Forbidden: insufficient permissions"
      });
    }

    return next();
  };
}

module.exports = roleMiddleware;
