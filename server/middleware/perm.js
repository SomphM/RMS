// permMiddleware(module, action) → 403 if user lacks that permission
const permMiddleware = (module, action = 'view') => (req, res, next) => {
  if (req.user?.Role === 'admin') return next();
  const perms = req.user?.permissions;
  if (!perms?.[module]?.[action]) {
    return res.status(403).json({ message: 'Forbidden' });
  }
  next();
};

module.exports = permMiddleware;
