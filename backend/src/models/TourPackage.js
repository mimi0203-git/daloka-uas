const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TourPackage = sequelize.define('TourPackage', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  package_name: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  price: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  visit_list: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: 'JSON string or comma-separated itinerary destinations'
  },
  included_amenities: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Comma or newline-separated included amenities'
  },
  image_url: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  is_published: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'tour_packages',
  underscored: true
});

module.exports = TourPackage;

