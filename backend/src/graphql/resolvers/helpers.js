const { hasPermission } = require('../../middleware/auth');

const checkAuth = (context, moduleName, action) => {
  if (!context.user) {
    throw new Error('Unauthenticated: Silakan login terlebih dahulu.');
  }
  if (moduleName && action && !hasPermission(context.user, moduleName, action)) {
    throw new Error(`Forbidden: Anda tidak memiliki izin '${action}' pada modul '${moduleName}'.`);
  }
};

module.exports = { checkAuth };

