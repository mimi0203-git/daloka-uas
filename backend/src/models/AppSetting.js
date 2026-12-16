const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const { DEFAULT_WHATSAPP_NUMBER } = require('../config/constants');

const AppSetting = sequelize.define('AppSetting', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  company_name: {
    type: DataTypes.STRING(150),
    allowNull: false,
    defaultValue: 'Daloka Travel Agent'
  },
  whatsapp_number: {
    type: DataTypes.STRING(30),
    allowNull: false,
    defaultValue: DEFAULT_WHATSAPP_NUMBER
  },
  company_address: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  company_email: {
    type: DataTypes.STRING(150),
    allowNull: true
  },
  instagram_url: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  invoice_footer: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'app_settings',
  underscored: true,
  createdAt: false,
  updatedAt: 'updated_at'
});

module.exports = AppSetting;

