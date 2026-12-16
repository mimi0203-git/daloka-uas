const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  resolveTableMeta,
  canAccessTable,
  listSoftDeletedSummary,
  listSoftDeletedRows,
  restoreSoftDeletedRow,
  restoreAllSoftDeletedRows,
  forceDeleteSoftDeletedRow
} = require('../utils/trashRegistry');

function resolveAuthorizedTable(req, res, action) {
  const meta = resolveTableMeta(req.params.table);
  if (!meta) {
    res.status(404).json({
      success: false,
      message: `Tabel "${req.params.table}" tidak dikenali.`
    });
    return null;
  }
  if (!canAccessTable(req.user, meta, action)) {
    res.status(403).json({
      success: false,
      message: `Akses ditolak: Anda tidak memiliki izin '${action}' untuk modul '${meta.module}'.`
    });
    return null;
  }
  return meta;
}

// GET summary of all tables with soft-delete counts
router.get('/trash/tables', authenticateToken, async (req, res) => {
  try {
    const data = await listSoftDeletedSummary(req.user);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET soft-deleted rows for a specific table
router.get('/trash/:table', authenticateToken, async (req, res) => {
  try {
    const meta = resolveAuthorizedTable(req, res, 'view');
    if (!meta) return;

    const { search = '', limit = 100 } = req.query;
    const rows = await listSoftDeletedRows(meta, { search, limit });
    res.json({ success: true, table: meta.key, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST restore all soft-deleted rows in a table
router.post('/trash/:table/restore-all', authenticateToken, async (req, res) => {
  try {
    const meta = resolveAuthorizedTable(req, res, 'restore');
    if (!meta) return;

    const result = await restoreAllSoftDeletedRows(meta, req.user);
    res.json({
      success: true,
      message: `${result.restoredCount} data pada tabel ${meta.key} berhasil di-restore.`,
      data: result
    });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
});

// Shared handler for restoring a single row
async function handleRestoreSingle(req, res) {
  try {
    const meta = resolveAuthorizedTable(req, res, 'restore');
    if (!meta) return;

    const restored = await restoreSoftDeletedRow(meta, req.params.id, req.user);
    res.json({
      success: true,
      message: `Data #${req.params.id} pada tabel ${meta.key} berhasil di-restore.`,
      data: restored
    });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
}

router.post('/trash/:table/:id/restore', authenticateToken, handleRestoreSingle);
router.post('/:table/:id/restore', authenticateToken, handleRestoreSingle);

// DELETE permanently remove a soft-deleted row
router.delete('/trash/:table/:id/force', authenticateToken, async (req, res) => {
  try {
    const meta = resolveAuthorizedTable(req, res, 'delete');
    if (!meta) return;

    await forceDeleteSoftDeletedRow(meta, req.params.id, req.user);
    res.json({
      success: true,
      message: `Data #${req.params.id} pada tabel ${meta.key} berhasil dihapus permanen.`
    });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, message: err.message });
  }
});

module.exports = router;
