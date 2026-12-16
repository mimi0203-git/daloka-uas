const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Booking = sequelize.define('Booking', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  booking_code: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  booking_date: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  participant_count: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 1
  },
  total_cost: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false
  },
  dp_amount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0.00
  },
  additional_cost: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0.00
  },
  additional_cost_note: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  remaining_balance: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0.00
  },
  payment_method: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  payment_status: {
    type: DataTypes.ENUM('BELUM_BAYAR', 'DP', 'LUNAS'),
    allowNull: false,
    defaultValue: 'BELUM_BAYAR'
  },
  booking_status: {
    type: DataTypes.ENUM('PENDING', 'CONFIRMED', 'SELESAI', 'DIBATALKAN'),
    allowNull: false,
    defaultValue: 'PENDING'
  },
  customer_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  package_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  schedule_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  custom_schedule_date: {
    type: DataTypes.DATEONLY,
    allowNull: true
  },
  custom_start_time: {
    type: DataTypes.TIME,
    allowNull: true
  },
  custom_end_time: {
    type: DataTypes.TIME,
    allowNull: true
  },
  reschedule_note: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  guide_id: {
    type: DataTypes.INTEGER,
    allowNull: true
  }
}, {
  tableName: 'bookings',
  underscored: true
});

module.exports = Booking;

