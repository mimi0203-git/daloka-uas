const { Op } = require('sequelize');
const {
  User,
  TourPackage,
  Schedule,
  Customer,
  Booking,
  CashFlow,
  AppSetting
} = require('../../models');
const { checkAuth } = require('./helpers');

module.exports = {
  CashFlow: {
    booking: async (cashFlow) => (cashFlow.booking_id ? await Booking.findByPk(cashFlow.booking_id) : null),
    creator: async (cashFlow) => (cashFlow.created_by ? await User.findByPk(cashFlow.created_by) : null)
  },

  Query: {
    cashFlows: async (_, { startDate, endDate, search }, context) => {
      checkAuth(context, 'cash_flows', 'view');
      const where = {};

      if (startDate && endDate) {
        where.transaction_date = {
          [Op.between]: [new Date(`${startDate} 00:00:00`), new Date(`${endDate} 23:59:59`)]
        };
      } else if (startDate) {
        where.transaction_date = { [Op.gte]: new Date(`${startDate} 00:00:00`) };
      } else if (endDate) {
        where.transaction_date = { [Op.lte]: new Date(`${endDate} 23:59:59`) };
      }

      if (search && search.trim() !== '') {
        where.description = { [Op.like]: `%${search.trim()}%` };
      }

      return await CashFlow.findAll({
        where,
        include: [
          { model: Booking, as: 'booking' },
          { model: User, as: 'creator' }
        ],
        order: [['transaction_date', 'DESC'], ['id', 'DESC']]
      });
    },

    cashFlowSummary: async (_, { startDate, endDate }, context) => {
      checkAuth(context, 'cash_flows', 'view');
      const where = {};
      if (startDate && endDate) {
        where.transaction_date = {
          [Op.between]: [new Date(`${startDate} 00:00:00`), new Date(`${endDate} 23:59:59`)]
        };
      }

      const flows = await CashFlow.findAll({ where });
      let totalMasuk = 0;
      let totalKeluar = 0;

      flows.forEach((f) => {
        const val = parseFloat(f.amount) || 0;
        if (f.type === 'MASUK') totalMasuk += val;
        else if (f.type === 'KELUAR') totalKeluar += val;
      });

      return {
        totalMasuk,
        totalKeluar,
        saldoBersih: totalMasuk - totalKeluar,
        count: flows.length
      };
    },

    dashboardStats: async (_, { startDate, endDate }, context) => {
      checkAuth(context, 'bookings', 'view');
      const bookingWhere = {};
      const cashWhere = {};

      if (startDate && endDate) {
        bookingWhere.booking_date = {
          [Op.between]: [new Date(`${startDate} 00:00:00`), new Date(`${endDate} 23:59:59`)]
        };
        cashWhere.transaction_date = {
          [Op.between]: [new Date(`${startDate} 00:00:00`), new Date(`${endDate} 23:59:59`)]
        };
      }

      const [bookings, cashFlows, readyCount, customerCount] = await Promise.all([
        Booking.findAll({ where: bookingWhere }),
        CashFlow.findAll({ where: cashWhere }),
        Schedule.count({ where: { status: 'READY' } }),
        Customer.count()
      ]);

      let totalRevenue = 0;
      bookings.forEach((b) => {
        if (b.booking_status !== 'DIBATALKAN') {
          totalRevenue += parseFloat(b.total_cost) || 0;
        }
      });

      let totalIncome = 0;
      let totalExpense = 0;
      cashFlows.forEach((c) => {
        const val = parseFloat(c.amount) || 0;
        if (c.type === 'MASUK') totalIncome += val;
        else totalExpense += val;
      });

      const recentBookings = await Booking.findAll({
        limit: 5,
        order: [['id', 'DESC']],
        include: [
          { model: Customer, as: 'customer' },
          { model: TourPackage, as: 'package' },
          { model: Schedule, as: 'schedule' }
        ]
      });

      const upcomingSchedules = await Schedule.findAll({
        where: { status: 'READY' },
        limit: 5,
        order: [['schedule_date', 'ASC']],
        include: [{ model: TourPackage, as: 'package' }]
      });

      return {
        totalBookings: bookings.length,
        totalRevenue,
        totalIncome,
        totalExpense,
        saldoBersih: totalIncome - totalExpense,
        totalReadySchedules: readyCount,
        totalCustomers: customerCount,
        recentBookings,
        upcomingSchedules
      };
    },

    appSetting: async () => {
      let setting = await AppSetting.findOne();
      if (!setting) {
        setting = await AppSetting.create({
          company_name: 'Daloka Travel Agent',
          whatsapp_number: require('../../config/constants').DEFAULT_WHATSAPP_NUMBER,
          company_address: 'Jl. Pariwisata Nusantara No. 10, Indonesia',
          company_email: 'admin@dalokatravel.id',
          invoice_footer: 'Terima kasih telah mempercayakan perjalanan Anda bersama Daloka Travel Agent.'
        });
      }
      return setting;
    }
  },

  Mutation: {
    createCashFlow: async (_, args, context) => {
      checkAuth(context, 'cash_flows', 'add');
      return await CashFlow.create({
        ...args,
        transaction_date: args.transaction_date ? new Date(args.transaction_date) : new Date(),
        created_by: context.user ? context.user.id : null
      });
    },

    deleteCashFlow: async (_, { id }, context) => {
      checkAuth(context, 'cash_flows', 'delete');
      const cashFlow = await CashFlow.findByPk(id);
      if (!cashFlow) throw new Error('Catatan keuangan tidak ditemukan.');
      await cashFlow.destroy();
      return true;
    },

    updateAppSetting: async (_, args, context) => {
      checkAuth(context, 'packages', 'edit');
      let setting = await AppSetting.findOne();
      if (!setting) {
        setting = await AppSetting.create(args);
      } else {
        await setting.update(args);
      }
      return setting;
    }
  }
};

