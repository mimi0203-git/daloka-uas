const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Customer = sequelize.define('Customer', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  customer_name: {
    type: DataTypes.STRING(150),
    allowNull: false
  },
  whatsapp_number: {
    type: DataTypes.STRING(30),
    allowNull: false
  }
}, {
  tableName: 'customers',
  underscored: true
});

module.exports = Customer;

