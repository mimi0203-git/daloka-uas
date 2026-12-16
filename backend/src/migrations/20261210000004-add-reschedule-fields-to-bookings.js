'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('bookings');
    if (!table.custom_schedule_date) {
      await queryInterface.addColumn('bookings', 'custom_schedule_date', {
        type: Sequelize.DATEONLY,
        allowNull: true
      });
    }
    if (!table.custom_start_time) {
      await queryInterface.addColumn('bookings', 'custom_start_time', {
        type: Sequelize.TIME,
        allowNull: true
      });
    }
    if (!table.custom_end_time) {
      await queryInterface.addColumn('bookings', 'custom_end_time', {
        type: Sequelize.TIME,
        allowNull: true
      });
    }
    if (!table.reschedule_note) {
      await queryInterface.addColumn('bookings', 'reschedule_note', {
        type: Sequelize.STRING(255),
        allowNull: true
      });
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable('bookings');
    if (table.reschedule_note) await queryInterface.removeColumn('bookings', 'reschedule_note');
    if (table.custom_end_time) await queryInterface.removeColumn('bookings', 'custom_end_time');
    if (table.custom_start_time) await queryInterface.removeColumn('bookings', 'custom_start_time');
    if (table.custom_schedule_date) await queryInterface.removeColumn('bookings', 'custom_schedule_date');
  }
};
