const allowRoles = (...allowedRoles) => {
  return (req, res, next) => {
    // req.user comes from authMiddleware
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Access denied: insufficient permissions",
      });
    }

    next(); // role allowed
  };
};

export default allowRoles;
