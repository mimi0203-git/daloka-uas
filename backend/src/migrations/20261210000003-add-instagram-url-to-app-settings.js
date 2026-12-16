'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('app_settings');
    if (!table.instagram_url) {
      await queryInterface.addColumn('app_settings', 'instagram_url', {
        type: Sequelize.STRING(255),
        allowNull: true,
        after: 'company_email'
      });
    }
  },

  async down(queryInterface) {
    const table = await queryInterface.describeTable('app_settings');
    if (table.instagram_url) {
      await queryInterface.removeColumn('app_settings', 'instagram_url');
    }
  }
};
