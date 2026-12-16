'use strict';

const ALL_TABLES = [
  'roles',
  'users',
  'tour_packages',
  'schedules',
  'guides',
  'customers',
  'bookings',
  'cash_flows',
  'app_settings',
  'activity_logs',
  'booking_payments',
  'promo_codes',
  'testimonials',
  'faqs'
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    for (const tableName of ALL_TABLES) {
      const cols = await queryInterface.describeTable(tableName);
      if (!cols.deleted_at) {
        await queryInterface.addColumn(tableName, 'deleted_at', {
          type: Sequelize.DATE,
          allowNull: true
        });
      }
    }
  },

  async down(queryInterface) {
    for (const tableName of ALL_TABLES) {
      const cols = await queryInterface.describeTable(tableName);
      if (cols.deleted_at) {
        await queryInterface.removeColumn(tableName, 'deleted_at');
      }
    }
  }
};
