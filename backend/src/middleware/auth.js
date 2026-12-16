const jwt = require('jsonwebtoken');
const { User, Role } = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || 'daloka_jwt_secret_key_super_secure_travel_2026';

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ success: false, message: 'Akses ditolak: Token autentikasi tidak ditemukan.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findByPk(decoded.id, {
      include: [{ model: Role, as: 'role' }],
      attributes: { exclude: ['password'] }
    });

    if (!user || !user.is_active) {
      return res.status(403).json({ success: false, message: 'Akun tidak aktif atau pengguna tidak ditemukan.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(403).json({ success: false, message: 'Token tidak valid atau telah kedaluwarsa.' });
  }
};

const hasPermission = (user, moduleName, action) => {
  if (!user || !user.role) return false;
  // If Master Admin role name, grant full access
  if (user.role.name === 'MASTER_ADMIN' || user.role.name === 'Master Admin') {
    return true;
  }
  const perms = user.role.permissions || {};
  const modPerms = perms[moduleName];
  if (!modPerms) return false;
  return !!modPerms[action];
};

const checkPermission = (moduleName, action) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Pengguna belum terautentikasi.' });
    }

    if (!hasPermission(req.user, moduleName, action)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak: Anda tidak memiliki izin '${action}' untuk modul '${moduleName}'.`
      });
    }

    next();
  };
};

module.exports = {
  authenticateToken,
  checkPermission,
  hasPermission,
  JWT_SECRET
};

