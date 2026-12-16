const { Op } = require('sequelize');
const {
  TourPackage,
  Schedule,
  Guide,
  Customer,
  Booking,
  BookingPayment,
  CashFlow,
  sequelize
} = require('../../models');
const { checkAuth } = require('./helpers');

module.exports = {
  Booking: {
    customer: async (booking) => await Customer.findByPk(booking.customer_id),
    package: async (booking) => await TourPackage.findByPk(booking.package_id),
    schedule: async (booking) => await Schedule.findByPk(booking.schedule_id),
    guide: async (booking) => (booking.guide_id ? await Guide.findByPk(booking.guide_id) : null),
    cash_flows: async (booking) => await CashFlow.findAll({ where: { booking_id: booking.id } })
  },

  Query: {
    bookings: async (_, { search, startDate, endDate, status, paymentStatus }, context) => {
      checkAuth(context, 'bookings', 'view');
      const where = {};
      const customerWhere = {};

      if (status) where.booking_status = status;
      if (paymentStatus) where.payment_status = paymentStatus;

      if (startDate && endDate) {
        where.booking_date = {
          [Op.between]: [new Date(`${startDate} 00:00:00`), new Date(`${endDate} 23:59:59`)]
        };
      } else if (startDate) {
        where.booking_date = { [Op.gte]: new Date(`${startDate} 00:00:00`) };
      } else if (endDate) {
        where.booking_date = { [Op.lte]: new Date(`${endDate} 23:59:59`) };
      }

      if (search && search.trim() !== '') {
        const term = `%${search.trim()}%`;
        where[Op.or] = [
          { booking_code: { [Op.like]: term } },
          { '$customer.customer_name$': { [Op.like]: term } },
          { '$package.package_name$': { [Op.like]: term } }
        ];
      }

      return await Booking.findAll({
        where,
        include: [
          { model: Customer, as: 'customer', where: Object.keys(customerWhere).length ? customerWhere : undefined },
          { model: TourPackage, as: 'package' },
          { model: Schedule, as: 'schedule' },
          { model: Guide, as: 'guide' }
        ],
        order: [['id', 'DESC']]
      });
    },

    booking: async (_, { id }, context) => {
      checkAuth(context, 'bookings', 'view');
      return await Booking.findByPk(id, {
        include: [
          { model: Customer, as: 'customer' },
          { model: TourPackage, as: 'package' },
          { model: Schedule, as: 'schedule' },
          { model: Guide, as: 'guide' }
        ]
      });
    },

    bookingByCode: async (_, { code }) => {
      return await Booking.findOne({
        where: { booking_code: code },
        include: [
          { model: Customer, as: 'customer' },
          { model: TourPackage, as: 'package' },
          { model: Schedule, as: 'schedule' },
          { model: Guide, as: 'guide' }
        ]
      });
    }
  },

  Mutation: {
    createBooking: async (_, { input }, context) => {
      checkAuth(context, 'bookings', 'add');

      const t = await sequelize.transaction();
      try {
        let customer;
        if (input.customer_id) {
          customer = await Customer.findByPk(input.customer_id, { transaction: t });
        }
        if (!customer) {
          customer = await Customer.findOne({
            where: { whatsapp_number: input.whatsapp_number },
            transaction: t
          });
          if (!customer) {
            customer = await Customer.create({
              customer_name: input.customer_name,
              whatsapp_number: input.whatsapp_number
            }, { transaction: t });
          }
        }

        const pkg = await TourPackage.findByPk(input.package_id, { transaction: t });
        if (!pkg) throw new Error('Paket wisata tidak valid.');

        const schedule = await Schedule.findByPk(input.schedule_id, { transaction: t });
        if (!schedule) throw new Error('Jadwal keberangkatan tidak valid.');
        if (String(schedule.package_id) !== String(pkg.id)) {
          throw new Error('Jadwal yang dipilih tidak sesuai dengan paket wisata.');
        }
        if (schedule.status === 'FULL') {
          throw new Error('Jadwal yang dipilih sudah berstatus FULL.');
        }

        const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const bookingCode = `DLK-${dateStr}-${randomNum}`;

        const paxCount = Math.max(1, parseInt(input.participant_count, 10) || 1);
        const baseCost = (parseFloat(pkg.price) || 0) * paxCount;
        const addCost = Math.max(0, parseFloat(input.additional_cost) || 0);
        const totalCost = baseCost + addCost;
        const dpAmount = Math.max(0, parseFloat(input.dp_amount) || 0);
        const minDp = totalCost * 0.5;
        if (dpAmount + 0.01 < minDp) {
          throw new Error(`Minimal DP wajib 50% dari total biaya (Rp ${Math.ceil(minDp).toLocaleString('id-ID')}).`);
        }
        const remainingBalance = Math.max(0, totalCost - dpAmount);

        let paymentStatus = input.payment_status || 'BELUM_BAYAR';
        if (dpAmount >= totalCost && totalCost > 0) {
          paymentStatus = 'LUNAS';
        } else if (dpAmount > 0) {
          paymentStatus = 'DP';
        }

        const booking = await Booking.create({
          booking_code: bookingCode,
          booking_date: new Date(),
          participant_count: input.participant_count,
          total_cost: totalCost,
          dp_amount: dpAmount,
          additional_cost: addCost,
          additional_cost_note: input.additional_cost_note || null,
          remaining_balance: remainingBalance,
          payment_method: input.payment_method || 'Transfer Bank',
          payment_status: paymentStatus,
          booking_status: input.booking_status || 'CONFIRMED',
          customer_id: customer.id,
          package_id: pkg.id,
          schedule_id: schedule.id,
          guide_id: input.guide_id || null
        }, { transaction: t });

        if (dpAmount > 0) {
          await CashFlow.create({
            type: 'MASUK',
            amount: dpAmount,
            description: `Pembayaran ${paymentStatus} Booking ${bookingCode} - ${customer.customer_name} (${pkg.package_name}) via ${input.payment_method}`,
            transaction_date: new Date(),
            booking_id: booking.id,
            created_by: context.user ? context.user.id : null
          }, { transaction: t });
        }

        await t.commit();

        return await Booking.findByPk(booking.id, {
          include: [
            { model: Customer, as: 'customer' },
            { model: TourPackage, as: 'package' },
            { model: Schedule, as: 'schedule' },
            { model: Guide, as: 'guide' }
          ]
        });
      } catch (err) {
        await t.rollback();
        throw err;
      }
    },

    updateBooking: async (_, { id, ...args }, context) => {
      checkAuth(context, 'bookings', 'edit');
      const booking = await Booking.findByPk(id, {
        include: [{ model: TourPackage, as: 'package' }, { model: Schedule, as: 'schedule' }]
      });
      if (!booking) throw new Error('Booking tidak ditemukan.');

      const previousPaymentStatus = booking.payment_status;
      const previousDp = parseFloat(booking.dp_amount) || 0;
      const previousAddCost = parseFloat(booking.additional_cost) || 0;

      let totalCost = parseFloat(booking.total_cost) || 0;
      let dpAmount = args.dp_amount !== undefined ? Math.max(0, parseFloat(args.dp_amount) || 0) : previousDp;
      const addCost = args.additional_cost !== undefined ? Math.max(0, parseFloat(args.additional_cost) || 0) : previousAddCost;

      if (args.participant_count !== undefined) {
        const pkgPrice = parseFloat(booking.package?.price) || 0;
        totalCost = (pkgPrice * Math.max(1, args.participant_count)) + addCost;
      } else if (args.additional_cost !== undefined) {
        const baseCost = Math.max(0, totalCost - previousAddCost);
        totalCost = baseCost + addCost;
      }

      let paymentStatus = args.payment_status || booking.payment_status;
      if (args.payment_status === undefined) {
        if (dpAmount >= totalCost && totalCost > 0) {
          paymentStatus = 'LUNAS';
        } else if (dpAmount > 0) {
          paymentStatus = 'DP';
        } else {
          paymentStatus = 'BELUM_BAYAR';
        }
      } else if (paymentStatus === 'LUNAS' && args.dp_amount === undefined && dpAmount < totalCost) {
        dpAmount = totalCost;
      }

      const remainingBalance = paymentStatus === 'LUNAS' ? 0 : Math.max(0, totalCost - dpAmount);

      await booking.update({
        ...args,
        total_cost: totalCost,
        dp_amount: dpAmount,
        additional_cost: addCost,
        remaining_balance: remainingBalance,
        payment_status: paymentStatus
      });

      if (paymentStatus === 'LUNAS' && previousPaymentStatus !== 'LUNAS') {
        const settlementAmount = Math.max(0, totalCost - previousDp);
        if (settlementAmount > 0) {
          await BookingPayment.create({
            booking_id: booking.id,
            amount: settlementAmount,
            payment_method: args.payment_method || booking.payment_method,
            payment_date: new Date().toISOString().slice(0, 10),
            note: 'Pelunasan booking',
            recorded_by: context.user ? context.user.id : null
          });
          await CashFlow.create({
            type: 'MASUK',
            amount: settlementAmount,
            description: `Pelunasan Sisa Booking ${booking.booking_code} via ${booking.payment_method}`,
            transaction_date: new Date(),
            booking_id: booking.id,
            created_by: context.user ? context.user.id : null
          });
        }
      }

      return await Booking.findByPk(id, {
        include: [
          { model: Customer, as: 'customer' },
          { model: TourPackage, as: 'package' },
          { model: Schedule, as: 'schedule' },
          { model: Guide, as: 'guide' }
        ]
      });
    },

    addAdditionalCost: async (_, { id, additional_cost, additional_cost_note }, context) => {
      checkAuth(context, 'bookings', 'edit');
      const booking = await Booking.findByPk(id, {
        include: [{ model: TourPackage, as: 'package' }]
      });
      if (!booking) throw new Error('Booking tidak ditemukan.');

      const addCost = Math.max(0, parseFloat(additional_cost) || 0);
      const prevAddCost = parseFloat(booking.additional_cost) || 0;
      const baseCost = Math.max(0, (parseFloat(booking.total_cost) || 0) - prevAddCost);
      const totalCost = baseCost + addCost;
      const remainingBalance = Math.max(0, totalCost - parseFloat(booking.dp_amount));

      let paymentStatus = booking.payment_status;
      if (remainingBalance > 0 && paymentStatus === 'LUNAS') {
        paymentStatus = 'DP';
      }

      await booking.update({
        additional_cost,
        additional_cost_note,
        total_cost: totalCost,
        remaining_balance: remainingBalance,
        payment_status: paymentStatus
      });

      return await Booking.findByPk(id, {
        include: [
          { model: Customer, as: 'customer' },
          { model: TourPackage, as: 'package' },
          { model: Schedule, as: 'schedule' },
          { model: Guide, as: 'guide' }
        ]
      });
    },

    rescheduleBooking: async (_, { id, schedule_id }, context) => {
      checkAuth(context, 'bookings', 'edit');
      const t = await sequelize.transaction();
      try {
        const booking = await Booking.findByPk(id, { transaction: t });
        if (!booking) throw new Error('Booking tidak ditemukan.');

        if (booking.booking_status === 'DIBATALKAN' || booking.booking_status === 'SELESAI') {
          throw new Error(`Booking dengan status ${booking.booking_status} tidak dapat di-reschedule.`);
        }

        if (String(booking.schedule_id) === String(schedule_id)) {
          throw new Error('Jadwal baru tidak boleh sama dengan jadwal saat ini.');
        }

        const newSchedule = await Schedule.findByPk(schedule_id, { transaction: t });

        if (!newSchedule) throw new Error('Jadwal baru tidak ditemukan.');
        if (String(newSchedule.package_id) !== String(booking.package_id)) {
          throw new Error('Jadwal baru harus berasal dari paket wisata yang sama.');
        }
        if (newSchedule.status === 'FULL') {
          throw new Error('Jadwal baru berstatus FULL.');
        }

        await booking.update({ schedule_id: newSchedule.id }, { transaction: t });
        await t.commit();

        return await Booking.findByPk(booking.id, {
          include: [
            { model: Customer, as: 'customer' },
            { model: TourPackage, as: 'package' },
            { model: Schedule, as: 'schedule' },
            { model: Guide, as: 'guide' }
          ]
        });
      } catch (err) {
        await t.rollback();
        throw err;
      }
    },

    deleteBooking: async (_, { id }, context) => {
      checkAuth(context, 'bookings', 'delete');
      const booking = await Booking.findByPk(id);
      if (!booking) throw new Error('Booking tidak ditemukan.');

      await booking.destroy();
      return true;
    }
  }
};

