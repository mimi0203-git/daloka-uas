import React, { useState, useEffect, useCallback } from 'react';
import { Trash2, RotateCcw, Search, RefreshCw, AlertTriangle } from 'lucide-react';
import { apiFetch, emitToast } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import useAutoRefresh from '../../hooks/useAutoRefresh';

export default function TrashModule() {
  const { lang } = useLanguage();
  const [tables, setTables] = useState([]);
  const [selectedTable, setSelectedTable] = useState('');
  const [rows, setRows] = useState([]);
  const [loadingTables, setLoadingTables] = useState(true);
  const [loadingRows, setLoadingRows] = useState(false);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState(null);

  const fetchTables = useCallback(async (preferredTable = '') => {
    try {
      const res = await apiFetch('/trash/tables');
      if (res.success) {
        const list = res.data || [];
        setTables(list);
        setSelectedTable((prev) => {
          const target = preferredTable || prev;
          if (target && list.some((t) => t.key === target)) return target;
          const withDeleted = list.find((t) => t.deletedCount > 0);
          return withDeleted?.key || list[0]?.key || '';
        });
      }
    } catch {
      // handled silently or via toast
    } finally {
      setLoadingTables(false);
    }
  }, []);

  const fetchRows = useCallback(async (tableKey, { silent = false } = {}) => {
    if (!tableKey) {
      setRows([]);
      return;
    }
    if (!silent) setLoadingRows(true);
    try {
      const res = await apiFetch(`/trash/${tableKey}?limit=100`);
      if (res.success) setRows(res.data || []);
    } catch {
      if (!silent) setRows([]);
    } finally {
      if (!silent) setLoadingRows(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (!active) return;
      await fetchTables();
    };
    init();
    return () => {
      active = false;
    };
  }, [fetchTables]);

  useEffect(() => {
    let active = true;
    if (!selectedTable) return undefined;
    const load = async () => {
      if (!active) return;
      await fetchRows(selectedTable);
    };
    load();
    return () => {
      active = false;
    };
  }, [selectedTable, fetchRows]);

  useAutoRefresh(() => {
    fetchTables(selectedTable);
    if (selectedTable) fetchRows(selectedTable, { silent: true });
  }, { intervalMs: 30000 });

  const activeTableMeta = tables.find((t) => t.key === selectedTable);
  const totalTrashCount = tables.reduce((sum, t) => sum + (Number(t.deletedCount) || 0), 0);

  const handleRestore = async (row) => {
    if (!selectedTable) return;
    setBusyId(row.id);
    try {
      const res = await apiFetch(`/trash/${selectedTable}/${row.id}/restore`, {
        method: 'POST'
      });
      emitToast(
        'success',
        res.message || (lang === 'id' ? 'Data berhasil di-restore.' : 'Record restored.')
      );
      await Promise.all([fetchTables(selectedTable), fetchRows(selectedTable)]);
    } catch {
      // apiFetch emits error toast on mutation
    } finally {
      setBusyId(null);
    }
  };

  const handleRestoreAll = async () => {
    if (!selectedTable || !activeTableMeta?.deletedCount) return;
    const confirmMsg =
      lang === 'id'
        ? `Restore semua (${activeTableMeta.deletedCount}) data yang terhapus di tabel "${activeTableMeta.labelId}"?`
        : `Restore all (${activeTableMeta.deletedCount}) deleted records in "${activeTableMeta.labelEn}"?`;
    if (!window.confirm(confirmMsg)) return;

    setBusyId('ALL');
    try {
      const res = await apiFetch(`/trash/${selectedTable}/restore-all`, {
        method: 'POST'
      });
      emitToast(
        'success',
        res.message || (lang === 'id' ? 'Semua data berhasil di-restore.' : 'All records restored.')
      );
      await Promise.all([fetchTables(selectedTable), fetchRows(selectedTable)]);
    } catch {
      // apiFetch emits error toast
    } finally {
      setBusyId(null);
    }
  };

  const handleForceDelete = async (row) => {
    if (!selectedTable) return;
    const confirmMsg =
      lang === 'id'
        ? `Hapus PERMANEN "${row.label}"? Data tidak dapat dikembalikan lagi.`
        : `PERMANENTLY delete "${row.label}"? This cannot be undone.`;
    if (!window.confirm(confirmMsg)) return;

    setBusyId(row.id);
    try {
      const res = await apiFetch(`/trash/${selectedTable}/${row.id}/force`, {
        method: 'DELETE'
      });
      emitToast(
        'success',
        res.message || (lang === 'id' ? 'Data dihapus permanen.' : 'Record permanently deleted.')
      );
      await Promise.all([fetchTables(selectedTable), fetchRows(selectedTable)]);
    } catch {
      // apiFetch emits error toast
    } finally {
      setBusyId(null);
    }
  };

  const filteredRows = rows.filter((row) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      row.label?.toLowerCase().includes(q) ||
      String(row.id).includes(q) ||
      JSON.stringify(row.data || {}).toLowerCase().includes(q)
    );
  });

  const formatSummaryFields = (data = {}) => {
    const ignored = new Set(['id', 'deleted_at', 'created_at', 'updated_at', 'createdAt', 'updatedAt']);
    return Object.entries(data)
      .filter(([k, v]) => !ignored.has(k) && v !== null && v !== undefined && v !== '')
      .slice(0, 4)
      .map(([k, v]) => {
        const valStr = typeof v === 'object' ? JSON.stringify(v) : String(v);
        return `${k}: ${valStr.length > 45 ? `${valStr.slice(0, 45)}…` : valStr}`;
      });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Trash2 className="w-5 h-5 text-sky-600" />
            {lang === 'id' ? 'Trash & Restore Database' : 'Database Trash & Restore'}
            <span className="text-xs font-bold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full border border-slate-200">
              {totalTrashCount} {lang === 'id' ? 'item' : 'items'}
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'id'
              ? 'Semua penghapusan data menggunakan soft-delete. Pilih tabel di bawah untuk melihat atau memulihkan (restore) data.'
              : 'All deletions use soft-delete. Select any table below to view or restore deleted records.'}
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder={lang === 'id' ? 'Cari di Trash...' : 'Search trash...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              fetchTables(selectedTable);
              fetchRows(selectedTable);
            }}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
            title={lang === 'id' ? 'Muat ulang' : 'Refresh'}
          >
            <RefreshCw className={`w-4 h-4 ${loadingTables || loadingRows ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* All Tables Selector Grid */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200/90 shadow-sm">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2">
          {tables.map((tbl) => {
            const isActive = tbl.key === selectedTable;
            return (
              <button
                key={tbl.key}
                type="button"
                onClick={() => setSelectedTable(tbl.key)}
                className={`text-left p-2.5 rounded-2xl border text-xs transition flex flex-col justify-between gap-1 ${
                  isActive
                    ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-500/20 text-sky-900'
                    : 'bg-slate-50/70 border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <span className="font-bold truncate">
                  {lang === 'id' ? tbl.labelId : tbl.labelEn}
                </span>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-mono text-slate-400 truncate">{tbl.key}</span>
                  <span
                    className={`text-[10px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${
                      tbl.deletedCount > 0
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-slate-200/80 text-slate-500'
                    }`}
                  >
                    {tbl.deletedCount}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Deleted Rows Table */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900">
              {activeTableMeta
                ? `${lang === 'id' ? activeTableMeta.labelId : activeTableMeta.labelEn} (${activeTableMeta.key})`
                : '-'}
            </h3>
            <p className="text-[11px] text-slate-500">
              {lang === 'id'
                ? 'Menampilkan data dengan status soft-delete (deleted_at terisi).'
                : 'Showing soft-deleted records (deleted_at is set).'}
            </p>
          </div>

          {activeTableMeta?.canRestore && activeTableMeta.deletedCount > 0 && (
            <button
              type="button"
              disabled={busyId === 'ALL'}
              onClick={handleRestoreAll}
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-sm transition disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {lang === 'id'
                  ? `Restore Semua (${activeTableMeta.deletedCount})`
                  : `Restore All (${activeTableMeta.deletedCount})`}
              </span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-400 uppercase tracking-wider font-bold">
                <th className="pb-3 px-3">ID</th>
                <th className="pb-3 px-3">{lang === 'id' ? 'Data' : 'Record'}</th>
                <th className="pb-3 px-3">{lang === 'id' ? 'Dihapus Pada' : 'Deleted At'}</th>
                <th className="pb-3 px-3 text-right">{lang === 'id' ? 'Aksi' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingRows ? (
                <tr>
                  <td colSpan="4" className="py-10 text-center text-slate-400">
                    Loading...
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan="4" className="py-10 text-center text-slate-400">
                    {lang === 'id'
                      ? 'Tidak ada data terhapus di tabel ini.'
                      : 'No soft-deleted records in this table.'}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 font-mono font-bold text-slate-500 whitespace-nowrap">
                      #{row.id}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-bold text-slate-900">{row.label}</p>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {formatSummaryFields(row.data).map((fieldText, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200/70"
                          >
                            {fieldText}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-500">
                      {row.deleted_at ? new Date(row.deleted_at).toLocaleString() : '-'}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {activeTableMeta?.canRestore && (
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() => handleRestore(row)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold transition disabled:opacity-50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Restore</span>
                          </button>
                        )}
                        {activeTableMeta?.canForceDelete && (
                          <button
                            type="button"
                            disabled={busyId === row.id}
                            onClick={() => handleForceDelete(row)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold transition disabled:opacity-50"
                            title={lang === 'id' ? 'Hapus Permanen' : 'Delete Permanently'}
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>{lang === 'id' ? 'Permanen' : 'Purge'}</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
