const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const BookingPayment = sequelize.define('BookingPayment', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  booking_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  amount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false
  },
  payment_method: {
    type: DataTypes.STRING(50),
    allowNull: false,
    defaultValue: 'Transfer Bank'
  },
  payment_date: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  note: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  recorded_by: {
    type: DataTypes.INTEGER,
    allowNull: true
  }
}, {
  tableName: 'booking_payments',
  underscored: true
});

module.exports = BookingPayment;

