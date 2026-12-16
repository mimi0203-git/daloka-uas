const { TourPackage, Schedule } = require('../../models');
const { checkAuth } = require('./helpers');

module.exports = {
  Schedule: {
    package: async (schedule) => await TourPackage.findByPk(schedule.package_id)
  },

  TourPackage: {
    schedules: async (pkg) => {
      return await Schedule.findAll({
        where: { package_id: pkg.id },
        order: [['schedule_date', 'ASC']]
      });
    }
  },

  Query: {
    tourPackages: async (_, { isPublishedOnly }) => {
      const where = {};
      if (isPublishedOnly) {
        where.is_published = true;
      }
      return await TourPackage.findAll({
        where,
        order: [['id', 'DESC']]
      });
    },

    tourPackage: async (_, { id }) => {
      return await TourPackage.findByPk(id, {
        include: [{ model: Schedule, as: 'schedules' }]
      });
    },

    schedules: async (_, { status, packageId }) => {
      const where = {};
      if (status) where.status = status;
      if (packageId) where.package_id = packageId;
      return await Schedule.findAll({
        where,
        include: [{ model: TourPackage, as: 'package' }],
        order: [['schedule_date', 'ASC']]
      });
    },

    readySchedules: async () => {
      return await Schedule.findAll({
        where: { status: 'READY' },
        include: [{ model: TourPackage, as: 'package' }],
        order: [['schedule_date', 'ASC']]
      });
    }
  },

  Mutation: {
    createPackage: async (_, args, context) => {
      checkAuth(context, 'packages', 'add');
      return await TourPackage.create(args);
    },

    updatePackage: async (_, { id, ...args }, context) => {
      checkAuth(context, 'packages', 'edit');
      const pkg = await TourPackage.findByPk(id);
      if (!pkg) throw new Error('Paket wisata tidak ditemukan.');
      await pkg.update(args);
      return pkg;
    },

    deletePackage: async (_, { id }, context) => {
      checkAuth(context, 'packages', 'delete');
      const pkg = await TourPackage.findByPk(id);
      if (!pkg) throw new Error('Paket wisata tidak ditemukan.');
      await pkg.destroy();
      return true;
    },

    createSchedule: async (_, args, context) => {
      checkAuth(context, 'schedules', 'add');
      return await Schedule.create(args);
    },

    updateSchedule: async (_, { id, ...args }, context) => {
      checkAuth(context, 'schedules', 'edit');
      const schedule = await Schedule.findByPk(id);
      if (!schedule) throw new Error('Jadwal tidak ditemukan.');
      await schedule.update(args);
      return schedule;
    },

    deleteSchedule: async (_, { id }, context) => {
      checkAuth(context, 'schedules', 'delete');
      const schedule = await Schedule.findByPk(id);
      if (!schedule) throw new Error('Jadwal tidak ditemukan.');
      await schedule.destroy();
      return true;
    }
  }
};

