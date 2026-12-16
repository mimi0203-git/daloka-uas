'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('tour_packages');
    if (!table.included_amenities) {
      await queryInterface.addColumn('tour_packages', 'included_amenities', {
        type: Sequelize.TEXT,
        allowNull: true,
        after: 'visit_list'
      });
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable('tour_packages');
    if (table.included_amenities) {
      await queryInterface.removeColumn('tour_packages', 'included_amenities');
    }
  }
};
