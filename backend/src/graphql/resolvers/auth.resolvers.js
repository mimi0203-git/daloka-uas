const jwt = require('jsonwebtoken');
const { User, Role } = require('../../models');
const { JWT_SECRET } = require('../../middleware/auth');
const { checkAuth } = require('./helpers');

module.exports = {
  Role: {
    permissions: (role) => {
      if (typeof role.permissions === 'object') {
        return JSON.stringify(role.permissions);
      }
      return role.permissions || '{}';
    }
  },

  Query: {
    me: async (_, __, context) => {
      if (!context.user) return null;
      return await User.findByPk(context.user.id, {
        include: [{ model: Role, as: 'role' }]
      });
    },

    roles: async (_, __, context) => {
      checkAuth(context, 'users_roles', 'view');
      return await Role.findAll({ order: [['id', 'ASC']] });
    },

    role: async (_, { id }, context) => {
      checkAuth(context, 'users_roles', 'view');
      return await Role.findByPk(id);
    },

    users: async (_, __, context) => {
      checkAuth(context, 'users_roles', 'view');
      return await User.findAll({
        include: [{ model: Role, as: 'role' }],
        order: [['id', 'ASC']]
      });
    },

    user: async (_, { id }, context) => {
      checkAuth(context, 'users_roles', 'view');
      return await User.findByPk(id, {
        include: [{ model: Role, as: 'role' }]
      });
    }
  },

  Mutation: {
    login: async (_, { username, password }) => {
      const user = await User.findOne({
        where: { username },
        include: [{ model: Role, as: 'role' }]
      });

      if (!user) {
        throw new Error('Username atau password salah.');
      }

      if (!user.is_active) {
        throw new Error('Akun Anda dinonaktifkan. Silakan hubungi Master Admin.');
      }

      const isValid = await user.comparePassword(password);
      if (!isValid) {
        throw new Error('Username atau password salah.');
      }

      const token = jwt.sign(
        { id: user.id, username: user.username, role_id: user.role_id },
        JWT_SECRET,
        { expiresIn: '7d' }
      );

      return { token, user };
    },

    createRole: async (_, { name, description, permissions }, context) => {
      checkAuth(context, 'users_roles', 'add');
      const existing = await Role.findOne({ where: { name }, paranoid: false });
      if (existing) {
        throw new Error(
          existing.deleted_at
            ? `Peran "${name}" ada di Trash (soft-delete). Silakan restore terlebih dahulu.`
            : `Peran "${name}" sudah ada.`
        );
      }
      const parsed = typeof permissions === 'string' ? JSON.parse(permissions) : permissions;
      return await Role.create({
        name,
        description,
        permissions: parsed
      });
    },

    updateRole: async (_, { id, name, description, permissions }, context) => {
      checkAuth(context, 'users_roles', 'edit');
      const role = await Role.findByPk(id);
      if (!role) throw new Error('Peran tidak ditemukan.');

      const updateData = {};
      if (name) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (permissions) {
        updateData.permissions = typeof permissions === 'string' ? JSON.parse(permissions) : permissions;
      }

      await role.update(updateData);
      return role;
    },

    deleteRole: async (_, { id }, context) => {
      checkAuth(context, 'users_roles', 'delete');
      const role = await Role.findByPk(id);
      if (!role) throw new Error('Peran tidak ditemukan.');
      if (role.name === 'MASTER_ADMIN' || role.name === 'Master Admin') {
        throw new Error('Peran Master Admin tidak dapat dihapus.');
      }

      const count = await User.count({ where: { role_id: id } });
      if (count > 0) {
        throw new Error(`Tidak dapat menghapus peran: Masih terdapat ${count} pengguna yang menggunakan peran ini.`);
      }

      await role.destroy();
      return true;
    },

    createUser: async (_, { name, username, password, role_id, is_active }, context) => {
      checkAuth(context, 'users_roles', 'add');
      const existing = await User.findOne({ where: { username }, paranoid: false });
      if (existing) {
        throw new Error(
          existing.deleted_at
            ? `Username "${username}" ada di Trash (soft-delete). Silakan restore terlebih dahulu.`
            : 'Username sudah digunakan.'
        );
      }

      return await User.create({
        name,
        username,
        password,
        role_id,
        is_active: is_active !== undefined ? is_active : true
      });
    },

    updateUser: async (_, { id, ...args }, context) => {
      checkAuth(context, 'users_roles', 'edit');
      const user = await User.findByPk(id);
      if (!user) throw new Error('Pengguna tidak ditemukan.');

      if (args.username && args.username !== user.username) {
        const existing = await User.findOne({ where: { username: args.username }, paranoid: false });
        if (existing) {
          throw new Error(
            existing.deleted_at
              ? `Username "${args.username}" ada di Trash (soft-delete). Silakan restore terlebih dahulu.`
              : 'Username sudah digunakan.'
          );
        }
      }

      const updateData = { ...args };
      if (!updateData.password) {
        delete updateData.password;
      }

      await user.update(updateData);
      return await User.findByPk(id, {
        include: [{ model: Role, as: 'role' }]
      });
    },

    deleteUser: async (_, { id }, context) => {
      checkAuth(context, 'users_roles', 'delete');
      if (context.user && String(context.user.id) === String(id)) {
        throw new Error('Tidak dapat menghapus akun yang sedang digunakan.');
      }
      const user = await User.findByPk(id);
      if (!user) throw new Error('Pengguna tidak ditemukan.');
      await user.destroy();
      return true;
    }
  }
};

