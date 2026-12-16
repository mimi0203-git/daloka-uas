const { Guide, Customer, Booking, TourPackage, Schedule } = require('../../models');
const { checkAuth } = require('./helpers');

module.exports = {
  Customer: {
    bookings: async (customer) => {
      return await Booking.findAll({
        where: { customer_id: customer.id },
        include: [
          { model: TourPackage, as: 'package' },
          { model: Schedule, as: 'schedule' },
          { model: Guide, as: 'guide' }
        ],
        order: [['booking_date', 'DESC']]
      });
    }
  },

  Query: {
    guides: async (_, { status }) => {
      const where = {};
      if (status) where.status = status;
      return await Guide.findAll({
        where,
        order: [['guide_name', 'ASC']]
      });
    },

    customers: async (_, __, context) => {
      checkAuth(context, 'customers', 'view');
      return await Customer.findAll({
        order: [['id', 'DESC']]
      });
    },

    customer: async (_, { id }, context) => {
      checkAuth(context, 'customers', 'view');
      return await Customer.findByPk(id);
    }
  },

  Mutation: {
    createGuide: async (_, args, context) => {
      checkAuth(context, 'guides', 'add');
      return await Guide.create(args);
    },

    updateGuide: async (_, { id, ...args }, context) => {
      checkAuth(context, 'guides', 'edit');
      const guide = await Guide.findByPk(id);
      if (!guide) throw new Error('Tour guide tidak ditemukan.');
      await guide.update(args);
      return guide;
    },

    deleteGuide: async (_, { id }, context) => {
      checkAuth(context, 'guides', 'delete');
      const guide = await Guide.findByPk(id);
      if (!guide) throw new Error('Tour guide tidak ditemukan.');
      await guide.destroy();
      return true;
    },

    createCustomer: async (_, args, context) => {
      checkAuth(context, 'customers', 'add');
      return await Customer.create(args);
    },

    updateCustomer: async (_, { id, ...args }, context) => {
      checkAuth(context, 'customers', 'edit');
      const customer = await Customer.findByPk(id);
      if (!customer) throw new Error('Customer tidak ditemukan.');
      await customer.update(args);
      return customer;
    },

    deleteCustomer: async (_, { id }, context) => {
      checkAuth(context, 'customers', 'delete');
      const customer = await Customer.findByPk(id);
      if (!customer) throw new Error('Customer tidak ditemukan.');
      await customer.destroy();
      return true;
    }
  }
};

