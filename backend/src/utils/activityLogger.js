const { ActivityLog } = require('../models');

/**
 * Safely write an entry to the activity_logs table without breaking the main request flow.
 */
async function logActivity({ user, action, module, target, details }) {
  try {
    await ActivityLog.create({
      user_id: user?.id || null,
      user_name: user?.name || user?.username || 'System',
      action,
      module,
      target_label: target ? String(target).slice(0, 150) : null,
      details: details || null
    });
  } catch (err) {
    console.error('ActivityLog write error:', err.message);
  }
}

module.exports = { logActivity };

