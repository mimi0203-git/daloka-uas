const { Op } = require('sequelize');
const {
  Role,
  User,
  TourPackage,
  Schedule,
  Guide,
  Customer,
  Booking,
  CashFlow,
  AppSetting,
  ActivityLog,
  BookingPayment,
  PromoCode,
  Testimonial,
  Faq
} = require('../models');
const { hasPermission } = require('../middleware/auth');
const { logActivity } = require('./activityLogger');

const TRASH_TABLES = [
  {
    key: 'tour_packages',
    aliases: ['packages', 'tour-packages'],
    labelId: 'Paket Wisata',
    labelEn: 'Tour Packages',
    model: TourPackage,
    module: 'packages',
    displayField: 'package_name',
    secondaryField: 'price'
  },
  {
    key: 'schedules',
    aliases: [],
    labelId: 'Jadwal Keberangkatan',
    labelEn: 'Schedules',
    model: Schedule,
    module: 'schedules',
    displayField: 'schedule_date',
    secondaryField: 'status'
  },
  {
    key: 'guides',
    aliases: [],
    labelId: 'Tour Guide',
    labelEn: 'Tour Guides',
    model: Guide,
    module: 'guides',
    displayField: 'guide_name',
    secondaryField: 'phone'
  },
  {
    key: 'customers',
    aliases: [],
    labelId: 'Customer',
    labelEn: 'Customers',
    model: Customer,
    module: 'customers',
    displayField: 'customer_name',
    secondaryField: 'whatsapp_number'
  },
  {
    key: 'bookings',
    aliases: [],
    labelId: 'Booking',
    labelEn: 'Bookings',
    model: Booking,
    module: 'bookings',
    displayField: 'booking_code',
    secondaryField: 'booking_status'
  },
  {
    key: 'booking_payments',
    aliases: ['booking-payments'],
    labelId: 'Pembayaran Booking',
    labelEn: 'Booking Payments',
    model: BookingPayment,
    module: 'bookings',
    displayField: 'payment_method',
    secondaryField: 'amount'
  },
  {
    key: 'cash_flows',
    aliases: ['cash-flows'],
    labelId: 'Arus Kas',
    labelEn: 'Cash Flows',
    model: CashFlow,
    module: 'cash_flows',
    displayField: 'description',
    secondaryField: 'amount'
  },
  {
    key: 'promo_codes',
    aliases: ['promos', 'promo-codes'],
    labelId: 'Kode Promo',
    labelEn: 'Promo Codes',
    model: PromoCode,
    module: 'packages',
    displayField: 'code',
    secondaryField: 'description'
  },
  {
    key: 'testimonials',
    aliases: [],
    labelId: 'Testimoni',
    labelEn: 'Testimonials',
    model: Testimonial,
    module: 'packages',
    displayField: 'name',
    secondaryField: 'trip'
  },
  {
    key: 'faqs',
    aliases: [],
    labelId: 'FAQ',
    labelEn: 'FAQs',
    model: Faq,
    module: 'packages',
    displayField: 'question_id',
    secondaryField: 'question_en'
  },
  {
    key: 'roles',
    aliases: [],
    labelId: 'Role (RBAC)',
    labelEn: 'Roles (RBAC)',
    model: Role,
    module: 'users_roles',
    displayField: 'name',
    secondaryField: 'description'
  },
  {
    key: 'users',
    aliases: [],
    labelId: 'Pengguna / Staff',
    labelEn: 'Users / Staff',
    model: User,
    module: 'users_roles',
    displayField: 'username',
    secondaryField: 'name',
    excludeAttrs: ['password']
  },
  {
    key: 'app_settings',
    aliases: ['settings', 'app-settings'],
    labelId: 'Pengaturan Travel',
    labelEn: 'App Settings',
    model: AppSetting,
    module: 'packages',
    displayField: 'company_name',
    secondaryField: 'company_email'
  },
  {
    key: 'activity_logs',
    aliases: ['activity-logs'],
    labelId: 'Log Aktivitas',
    labelEn: 'Activity Logs',
    model: ActivityLog,
    module: 'packages',
    displayField: 'action',
    secondaryField: 'target_label'
  }
];

function resolveTableMeta(tableKey) {
  const normalized = String(tableKey || '').trim().toLowerCase();
  return TRASH_TABLES.find(
    (t) => t.key === normalized || t.aliases.includes(normalized)
  ) || null;
}

function canAccessTable(user, meta, action) {
  if (!user || !meta) return false;
  if (action === 'restore') {
    return hasPermission(user, meta.module, 'edit') || hasPermission(user, meta.module, 'delete');
  }
  return hasPermission(user, meta.module, action);
}

function sanitizeRecord(record, meta) {
  const plain = typeof record?.toJSON === 'function' ? record.toJSON() : { ...record };
  if (Array.isArray(meta.excludeAttrs)) {
    for (const attr of meta.excludeAttrs) {
      delete plain[attr];
    }
  }
  return plain;
}

function getRowLabel(row, meta) {
  const primary = row?.[meta.displayField];
  const secondary = meta.secondaryField ? row?.[meta.secondaryField] : null;
  if (primary && secondary && String(primary) !== String(secondary)) {
    return `${primary} (${secondary})`;
  }
  return String(primary || `#${row?.id || ''}`);
}

async function listSoftDeletedSummary(user) {
  const permitted = TRASH_TABLES.filter((meta) => canAccessTable(user, meta, 'view'));
  const results = await Promise.all(
    permitted.map(async (meta) => {
      const deletedCount = await meta.model.count({
        where: { deleted_at: { [Op.ne]: null } },
        paranoid: false
      });
      return {
        key: meta.key,
        labelId: meta.labelId,
        labelEn: meta.labelEn,
        module: meta.module,
        deletedCount,
        canRestore: canAccessTable(user, meta, 'restore'),
        canForceDelete: canAccessTable(user, meta, 'delete')
      };
    })
  );
  return results;
}

async function listSoftDeletedRows(meta, { search = '', limit = 100 } = {}) {
  const attributes = meta.excludeAttrs?.length ? { exclude: meta.excludeAttrs } : undefined;
  const rows = await meta.model.findAll({
    where: { deleted_at: { [Op.ne]: null } },
    paranoid: false,
    attributes,
    order: [['deleted_at', 'DESC'], ['id', 'DESC']],
    limit: Math.min(200, Math.max(1, Number(limit) || 100))
  });

  const term = String(search || '').trim().toLowerCase();
  const mapped = rows.map((row) => {
    const data = sanitizeRecord(row, meta);
    return {
      id: data.id,
      label: getRowLabel(data, meta),
      deleted_at: data.deleted_at,
      data
    };
  });

  if (!term) return mapped;
  return mapped.filter((item) =>
    item.label.toLowerCase().includes(term) ||
    JSON.stringify(item.data).toLowerCase().includes(term)
  );
}

async function restoreSoftDeletedRow(meta, id, user) {
  const row = await meta.model.findByPk(id, { paranoid: false });
  if (!row) {
    const err = new Error(`Data dengan ID ${id} pada tabel ${meta.key} tidak ditemukan.`);
    err.statusCode = 404;
    throw err;
  }
  if (!row.deleted_at) {
    const err = new Error(`Data dengan ID ${id} pada tabel ${meta.key} tidak berada di Trash.`);
    err.statusCode = 400;
    throw err;
  }

  await row.restore();
  const sanitized = sanitizeRecord(row, meta);

  await logActivity({
    user,
    action: 'RESTORE',
    module: meta.key,
    target: getRowLabel(sanitized, meta),
    details: `Restore data #${id} dari tabel ${meta.key}`
  });

  return sanitized;
}

async function restoreAllSoftDeletedRows(meta, user) {
  const count = await meta.model.count({
    where: { deleted_at: { [Op.ne]: null } },
    paranoid: false
  });
  if (count === 0) return { restoredCount: 0 };

  await meta.model.restore({
    where: { deleted_at: { [Op.ne]: null } }
  });

  await logActivity({
    user,
    action: 'RESTORE_ALL',
    module: meta.key,
    target: meta.key,
    details: `Restore ${count} data dari tabel ${meta.key}`
  });

  return { restoredCount: count };
}

async function forceDeleteSoftDeletedRow(meta, id, user) {
  if (meta.key === 'users' && user && String(user.id) === String(id)) {
    const err = new Error('Tidak dapat menghapus permanen akun Anda sendiri.');
    err.statusCode = 400;
    throw err;
  }

  const row = await meta.model.findByPk(id, { paranoid: false });
  if (!row) {
    const err = new Error(`Data dengan ID ${id} pada tabel ${meta.key} tidak ditemukan.`);
    err.statusCode = 404;
    throw err;
  }
  if (!row.deleted_at) {
    const err = new Error('Hanya data yang sudah di-soft-delete (di Trash) yang dapat dihapus permanen.');
    err.statusCode = 400;
    throw err;
  }

  const label = getRowLabel(row, meta);
  await row.destroy({ force: true });

  await logActivity({
    user,
    action: 'FORCE_DELETE',
    module: meta.key,
    target: label,
    details: `Hapus permanen data #${id} dari tabel ${meta.key}`
  });

  return true;
}

module.exports = {
  TRASH_TABLES,
  resolveTableMeta,
  canAccessTable,
  listSoftDeletedSummary,
  listSoftDeletedRows,
  restoreSoftDeletedRow,
  restoreAllSoftDeletedRows,
  forceDeleteSoftDeletedRow
};
