const {
  resolveTableMeta,
  canAccessTable,
  listSoftDeletedSummary,
  listSoftDeletedRows,
  restoreSoftDeletedRow,
  restoreAllSoftDeletedRows,
  forceDeleteSoftDeletedRow
} = require('../../utils/trashRegistry');
const { checkAuth } = require('./helpers');

function resolveAuthorizedMeta(context, table, action) {
  checkAuth(context);
  const meta = resolveTableMeta(table);
  if (!meta) {
    throw new Error(`Tabel "${table}" tidak dikenali.`);
  }
  if (!canAccessTable(context.user, meta, action)) {
    throw new Error(`Forbidden: Anda tidak memiliki izin '${action}' untuk modul '${meta.module}'.`);
  }
  return meta;
}

module.exports = {
  Query: {
    trashTables: async (_, __, context) => {
      checkAuth(context);
      return await listSoftDeletedSummary(context.user);
    },

    trashRecords: async (_, { table, search, limit }, context) => {
      const meta = resolveAuthorizedMeta(context, table, 'view');
      const rows = await listSoftDeletedRows(meta, { search, limit });
      return rows.map((row) => ({
        id: row.id,
        label: row.label,
        deleted_at: row.deleted_at ? new Date(row.deleted_at).toISOString() : '',
        data: JSON.stringify(row.data)
      }));
    }
  },

  Mutation: {
    restoreRecord: async (_, { table, id }, context) => {
      const meta = resolveAuthorizedMeta(context, table, 'restore');
      const restored = await restoreSoftDeletedRow(meta, id, context.user);
      return {
        id: restored.id,
        label: String(restored.id),
        deleted_at: '',
        data: JSON.stringify(restored)
      };
    },

    restoreAllRecords: async (_, { table }, context) => {
      const meta = resolveAuthorizedMeta(context, table, 'restore');
      const { restoredCount } = await restoreAllSoftDeletedRows(meta, context.user);
      return restoredCount;
    },

    forceDeleteRecord: async (_, { table, id }, context) => {
      const meta = resolveAuthorizedMeta(context, table, 'delete');
      return await forceDeleteSoftDeletedRow(meta, id, context.user);
    }
  }
};
