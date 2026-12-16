'use strict';

const { DEFAULT_WHATSAPP_NUMBER } = require('../config/constants');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('app_settings', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      company_name: {
        type: Sequelize.STRING(150),
        allowNull: false,
        defaultValue: 'Daloka Travel Agent'
      },
      whatsapp_number: {
        type: Sequelize.STRING(30),
        allowNull: false,
        defaultValue: DEFAULT_WHATSAPP_NUMBER
      },
      company_address: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      company_email: {
        type: Sequelize.STRING(150),
        allowNull: true
      },
      invoice_footer: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
      }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('app_settings');
  }
};

