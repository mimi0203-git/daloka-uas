const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Schedule = sequelize.define('Schedule', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  package_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  schedule_date: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  start_time: {
    type: DataTypes.TIME,
    allowNull: false
  },
  end_time: {
    type: DataTypes.TIME,
    allowNull: false
  },
  quota: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 15
  },
  booked_quota: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  status: {
    type: DataTypes.ENUM('READY', 'FULL'),
    allowNull: false,
    defaultValue: 'READY'
  }
}, {
  tableName: 'schedules',
  underscored: true
});

module.exports = Schedule;

