const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Guide = sequelize.define('Guide', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  guide_name: {
    type: DataTypes.STRING(150),
    allowNull: false
  },
  phone: {
    type: DataTypes.STRING(30),
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('AVAILABLE', 'NOT_AVAILABLE'),
    allowNull: false,
    defaultValue: 'AVAILABLE'
  }
}, {
  tableName: 'guides',
  underscored: true
});

module.exports = Guide;

