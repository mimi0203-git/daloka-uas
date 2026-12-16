import React, { useState, useEffect } from 'react';
import {
  Shield,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  ShieldCheck
} from 'lucide-react';
import { apiFetch, emitToast } from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import useAutoRefresh from '../../hooks/useAutoRefresh';

export default function RolesUsersModule({ user }) {
  const [activeTab, setActiveTab] = useState('roles'); // 'roles' or 'users'
  const [roles, setRoles] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const { t, lang } = useLanguage();

  const MODULE_LIST = [
    { id: 'packages', label: lang === 'en' ? 'Tour Packages' : 'Paket Wisata' },
    { id: 'schedules', label: lang === 'en' ? 'Schedules & Ready Recap' : 'Jadwal & Rekap Ready' },
    { id: 'guides', label: lang === 'en' ? 'Tour Guides' : 'Tour Guide' },
    { id: 'customers', label: lang === 'en' ? 'Customers Data' : 'Data Customer' },
    { id: 'bookings', label: lang === 'en' ? 'Booking Transactions' : 'Transaksi Booking' },
    { id: 'invoices', label: lang === 'en' ? 'Invoice Templates' : 'Template Invoice' },
    { id: 'cash_flows', label: lang === 'en' ? 'Financial Ledger' : 'Laporan Keuangan (Ledger)' },
    { id: 'users_roles', label: lang === 'en' ? 'RBAC Role & Users' : 'Manajemen Role & User (RBAC)' }
  ];

  const ACTION_LIST = [
    { id: 'view', label: 'View' },
    { id: 'add', label: 'Add' },
    { id: 'edit', label: 'Edit' },
    { id: 'delete', label: 'Delete' },
    { id: 'report', label: 'Report' }
  ];

  // Role Modal States
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [isEditingRole, setIsEditingRole] = useState(false);
  const [currentRoleId, setCurrentRoleId] = useState(null);
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [permissionsMatrix, setPermissionsMatrix] = useState({});

  // User Modal States
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [userName, setUserName] = useState('');
  const [userUsername, setUserUsername] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userRoleId, setUserRoleId] = useState('');
  const [userIsActive, setUserIsActive] = useState(true);

  const fetchData = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [rRes, uRes] = await Promise.all([
        apiFetch('/roles'),
        apiFetch('/users')
      ]);
      if (rRes.success) setRoles(rRes.data);
      if (uRes.success) setUsersList(uRes.data);
    } catch (err) {
      if (!silent) setErrorMsg(err.message || 'Failed to load roles & users.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useAutoRefresh(() => fetchData({ silent: true }), { intervalMs: 30000 });

  // Open Create Role Modal
  const openCreateRoleModal = () => {
    setIsEditingRole(false);
    setCurrentRoleId(null);
    setRoleName('');
    setRoleDesc('');

    // Default permissions matrix
    const matrix = {};
    MODULE_LIST.forEach((m) => {
      matrix[m.id] = { view: true, add: false, edit: false, delete: false, report: false };
    });
    setPermissionsMatrix(matrix);
    setRoleModalOpen(true);
    setErrorMsg('');
  };

  // Open Edit Role Modal
  const openEditRoleModal = (role) => {
    setIsEditingRole(true);
    setCurrentRoleId(role.id);
    setRoleName(role.name);
    setRoleDesc(role.description || '');

    let matrix = {};
    try {
      matrix = typeof role.permissions === 'string' ? JSON.parse(role.permissions) : role.permissions;
    } catch {
      matrix = {};
    }

    // Ensure all modules present
    const completedMatrix = {};
    MODULE_LIST.forEach((m) => {
      completedMatrix[m.id] = {
        view: !!matrix?.[m.id]?.view,
        add: !!matrix?.[m.id]?.add,
        edit: !!matrix?.[m.id]?.edit,
        delete: !!matrix?.[m.id]?.delete,
        report: !!matrix?.[m.id]?.report
      };
    });

    setPermissionsMatrix(completedMatrix);
    setRoleModalOpen(true);
    setErrorMsg('');
  };

  const handleTogglePermission = (modId, actId) => {
    setPermissionsMatrix((prev) => ({
      ...prev,
      [modId]: {
        ...prev[modId],
        [actId]: !prev[modId]?.[actId]
      }
    }));
  };

  const handleSelectAllRow = (modId, val) => {
    setPermissionsMatrix((prev) => ({
      ...prev,
      [modId]: {
        view: val,
        add: val,
        edit: val,
        delete: val,
        report: val
      }
    }));
  };

  const handleSaveRole = async (e) => {
    e.preventDefault();
    if (!roleName.trim()) {
      const msg = 'Role name is required.';
      setErrorMsg(msg);
      emitToast('error', msg);
      return;
    }

    try {
      const payload = {
        name: roleName.trim(),
        description: roleDesc,
        permissions: permissionsMatrix
      };

      if (isEditingRole) {
        await apiFetch(`/roles/${currentRoleId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        const msg = `Role "${roleName}" updated successfully.`;
        setSuccessMsg(msg);
        emitToast('success', msg);
      } else {
        await apiFetch('/roles', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        const msg = `Role "${roleName}" created successfully.`;
        setSuccessMsg(msg);
        emitToast('success', msg);
      }

      setRoleModalOpen(false);
      fetchData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleDeleteRole = async (id, name) => {
    if (!window.confirm(`${t('confirmDeleteRole')} "${name}"?`)) return;
    try {
      await apiFetch(`/roles/${id}`, { method: 'DELETE' });
      const msg = `Role "${name}" deleted.`;
      setSuccessMsg(msg);
      emitToast('success', msg);
      fetchData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // User Handlers
  const openCreateUserModal = () => {
    setIsEditingUser(false);
    setCurrentUserId(null);
    setUserName('');
    setUserUsername('');
    setUserPassword('');
    setUserRoleId(roles[0]?.id || '');
    setUserIsActive(true);
    setUserModalOpen(true);
    setErrorMsg('');
  };

  const openEditUserModal = (u) => {
    setIsEditingUser(true);
    setCurrentUserId(u.id);
    setUserName(u.name);
    setUserUsername(u.username);
    setUserPassword('');
    setUserRoleId(u.role_id);
    setUserIsActive(u.is_active);
    setUserModalOpen(true);
    setErrorMsg('');
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!userName.trim() || !userUsername.trim() || !userRoleId) {
      const msg = 'Name, username, and role are required.';
      setErrorMsg(msg);
      emitToast('error', msg);
      return;
    }
    if (!isEditingUser && !userPassword) {
      const msg = 'Password is required for new users.';
      setErrorMsg(msg);
      emitToast('error', msg);
      return;
    }

    try {
      const payload = {
        name: userName.trim(),
        username: userUsername.trim(),
        role_id: userRoleId,
        is_active: userIsActive
      };
      if (userPassword) payload.password = userPassword;

      if (isEditingUser) {
        await apiFetch(`/users/${currentUserId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        const msg = `User "${userName}" updated successfully.`;
        setSuccessMsg(msg);
        emitToast('success', msg);
      } else {
        await apiFetch('/users', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        const msg = `User "${userName}" created successfully.`;
        setSuccessMsg(msg);
        emitToast('success', msg);
      }

      setUserModalOpen(false);
      fetchData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleDeleteUser = async (id, name) => {
    if (!window.confirm(`${t('confirmDeleteUser')} "${name}"?`)) return;
    try {
      await apiFetch(`/users/${id}`, { method: 'DELETE' });
      const msg = `User "${name}" deleted.`;
      setSuccessMsg(msg);
      emitToast('success', msg);
      fetchData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200 mb-1">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
            <span>{t('dynamicRbacBadge')}</span>
          </div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            {t('rbacModuleTitle')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('rbacModuleSubtitle')}
          </p>
        </div>

        {/* Tab Switcher & Add Button */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-bold text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab('roles')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'roles' ? 'bg-white text-slate-900 shadow-sm' : 'hover:text-slate-900'
              }`}
            >
              {t('rolesTab')} ({roles.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'users' ? 'bg-white text-slate-900 shadow-sm' : 'hover:text-slate-900'
              }`}
            >
              {t('usersTab')} ({usersList.length})
            </button>
          </div>

          {activeTab === 'roles' ? (
            <button
              type="button"
              onClick={openCreateRoleModal}
              className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-sky-600/20 transition flex items-center gap-1.5 active:scale-95 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{t('addRoleBtn')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={openCreateUserModal}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center gap-1.5 active:scale-95 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{t('addUserBtn')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-4 rounded-2xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-4 rounded-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* TAB 1: ROLES MANAGEMENT */}
      {activeTab === 'roles' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {roles.map((r) => {
            let perms = {};
            try {
              perms = typeof r.permissions === 'string' ? JSON.parse(r.permissions) : r.permissions;
            } catch {
              perms = {};
            }

            const isMaster = r.name === 'MASTER_ADMIN' || r.name === 'Master Admin';
            const usersWithRole = usersList.filter((u) => u.role_id === r.id);

            return (
              <div
                key={r.id}
                className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col justify-between hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
                        <Shield className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-base">{r.name}</h3>
                        <span className="text-[10px] text-slate-400 font-medium">Role ID #{r.id}</span>
                      </div>
                    </div>

                    {!isMaster && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditRoleModal(r)}
                          className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition"
                          title="Edit Permissions"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRole(r.id, r.name)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Delete Role"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 mb-4 line-clamp-2 leading-relaxed">
                    {r.description || 'No description provided.'}
                  </p>

                  {/* Summary of permissions */}
                  <div className="space-y-1.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-[11px]">
                    <span className="font-bold text-slate-700 block mb-1">
                      {lang === 'en' ? 'Access Summary:' : 'Ringkasan Hak Akses:'}
                    </span>
                    {MODULE_LIST.slice(0, 4).map((m) => {
                      const modP = perms?.[m.id] || {};
                      const hasView = !!modP.view;
                      const hasEdit = !!modP.edit;
                      return (
                        <div key={m.id} className="flex items-center justify-between text-slate-600">
                          <span>{m.label}:</span>
                          <span className={`font-bold ${hasView ? 'text-emerald-700' : 'text-slate-400'}`}>
                            {hasView ? (hasEdit ? 'Full / Edit' : 'Read Only') : 'No Access'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Assigned Users Count */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">
                    {usersWithRole.length} {t('activeUsersCount')}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditRoleModal(r)}
                    className="text-sky-600 font-bold hover:underline"
                  >
                    {t('configureMatrixBtn')} &rarr;
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: USERS MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                  <th className="py-4 px-5">{t('thNameProfile')}</th>
                  <th className="py-4 px-5">{t('thUsernameLogin')}</th>
                  <th className="py-4 px-5">{t('thAssignedRole')}</th>
                  <th className="py-4 px-5 text-center">{t('thAccountStatus')}</th>
                  <th className="py-4 px-5 text-center">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center shrink-0 border border-slate-200">
                          {u.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 text-sm">{u.name}</p>
                          <span className="text-[10px] text-slate-400">ID #{u.id}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-5 whitespace-nowrap">
                      <span className="font-mono text-slate-800 font-semibold bg-slate-100 px-2 py-1 rounded-md">
                        {u.username}
                      </span>
                    </td>

                    <td className="py-4 px-5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-bold text-sky-800 bg-sky-50 px-2.5 py-1 rounded-full border border-sky-200">
                        <Shield className="w-3 h-3 text-sky-600" />
                        {u.role?.name || 'No Role'}
                      </span>
                    </td>

                    <td className="py-4 px-5 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full font-bold text-[10px] ${
                          u.is_active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {u.is_active ? t('statusActive') : t('statusInactive')}
                      </span>
                    </td>

                    <td className="py-4 px-5 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditUserModal(u)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 border border-slate-200 transition"
                          title={t('edit')}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {u.id !== user?.id && (
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u.id, u.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition"
                            title={t('delete')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Role with Granular Permission Checkbox Matrix */}
      {roleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isEditingRole ? t('modalRoleConfigTitle') : t('addRoleBtn')}
                </h3>
                <p className="text-xs text-slate-500">
                  {t('modalRoleConfigSubtitle')}
                </p>
              </div>
              <button onClick={() => setRoleModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">{t('fieldRoleName')}</label>
                  <input
                    type="text"
                    placeholder="e.g. Operations Admin, Cashier, Guide..."
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">{t('fieldRoleDesc')}</label>
                  <input
                    type="text"
                    placeholder="e.g. Responsible for cashier payment handling..."
                    value={roleDesc}
                    onChange={(e) => setRoleDesc(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              {/* Granular Permission Matrix Table */}
              <div className="pt-2">
                <label className="font-bold text-slate-800 block mb-2 text-sm">
                  {t('granularMatrixTitle')}
                </label>
                <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-inner">
                  <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100/80 border-b border-slate-200 font-bold text-slate-700 uppercase tracking-wider">
                        <th className="py-3 px-4">{t('thModuleName')}</th>
                        {ACTION_LIST.map((act) => (
                          <th key={act.id} className="py-3 px-2 text-center">
                            {act.label}
                          </th>
                        ))}
                        <th className="py-3 px-3 text-center">{t('thQuickAction')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {MODULE_LIST.map((mod) => (
                        <tr key={mod.id} className="hover:bg-slate-50/70 transition">
                          <td className="py-3 px-4 font-bold text-slate-900">
                            {mod.label}
                          </td>
                          {ACTION_LIST.map((act) => {
                            const isChecked = !!permissionsMatrix?.[mod.id]?.[act.id];
                            return (
                              <td key={act.id} className="py-3 px-2 text-center">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleTogglePermission(mod.id, act.id)}
                                  className="w-4 h-4 text-sky-600 rounded border-slate-300 focus:ring-sky-500 cursor-pointer"
                                />
                              </td>
                            );
                          })}
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleSelectAllRow(mod.id, true)}
                              className="text-[10px] text-sky-600 font-bold hover:underline mr-2"
                            >
                              {t('btnSelectAll')}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSelectAllRow(mod.id, false)}
                              className="text-[10px] text-slate-400 font-bold hover:underline"
                            >
                              {t('btnResetAll')}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRoleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold shadow-md shadow-sky-600/20 transition"
                >
                  {t('saveRoleBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal User */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900">
                {isEditingUser ? t('modalEditUserTitle') : t('modalUserTitle')}
              </h3>
              <button onClick={() => setUserModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldUserFullName')}</label>
                <input
                  type="text"
                  placeholder="e.g. Marcela Kartika"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldUserUsername')}</label>
                <input
                  type="text"
                  placeholder="e.g. marcela"
                  value={userUsername}
                  onChange={(e) => setUserUsername(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {t('fieldUserPassword')} {isEditingUser && <span className="font-normal text-slate-400">{t('fieldPasswordLeaveBlank')}</span>}
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  {...(!isEditingUser ? { required: true } : {})}
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">{t('fieldAssignRole')}</label>
                <select
                  value={userRoleId}
                  onChange={(e) => setUserRoleId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 font-bold"
                  required
                >
                  <option value="">-- {t('fieldAssignRole')} --</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  {t('multiUserSameRoleNote')}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="user_active"
                  checked={userIsActive}
                  onChange={(e) => setUserIsActive(e.target.checked)}
                  className="w-4 h-4 text-sky-600 rounded border-slate-300 focus:ring-sky-500 cursor-pointer"
                />
                <label htmlFor="user_active" className="font-bold text-slate-700 cursor-pointer">
                  {t('fieldUserActiveCheckbox')}
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md shadow-emerald-600/20 transition"
                >
                  {t('saveUserBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
