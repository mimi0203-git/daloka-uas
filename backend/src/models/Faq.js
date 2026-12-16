const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Faq = sequelize.define('Faq', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  question_id: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  answer_id: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  question_en: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  answer_en: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  sort_order: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  is_published: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  }
}, {
  tableName: 'faqs',
  underscored: true
});

module.exports = Faq;

