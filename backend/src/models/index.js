const sequelize = require('../config/database');
const Role = require('./Role');
const User = require('./User');
const TourPackage = require('./TourPackage');
const Schedule = require('./Schedule');
const Guide = require('./Guide');
const Customer = require('./Customer');
const Booking = require('./Booking');
const CashFlow = require('./CashFlow');
const AppSetting = require('./AppSetting');
const ActivityLog = require('./ActivityLog');
const BookingPayment = require('./BookingPayment');
const PromoCode = require('./PromoCode');
const Testimonial = require('./Testimonial');
const Faq = require('./Faq');

// Associations
Role.hasMany(User, { foreignKey: 'role_id', as: 'users' });
User.belongsTo(Role, { foreignKey: 'role_id', as: 'role' });

TourPackage.hasMany(Schedule, { foreignKey: 'package_id', as: 'schedules' });
Schedule.belongsTo(TourPackage, { foreignKey: 'package_id', as: 'package' });

TourPackage.hasMany(Booking, { foreignKey: 'package_id', as: 'bookings' });
Booking.belongsTo(TourPackage, { foreignKey: 'package_id', as: 'package' });

Schedule.hasMany(Booking, { foreignKey: 'schedule_id', as: 'bookings' });
Booking.belongsTo(Schedule, { foreignKey: 'schedule_id', as: 'schedule' });

Customer.hasMany(Booking, { foreignKey: 'customer_id', as: 'bookings' });
Booking.belongsTo(Customer, { foreignKey: 'customer_id', as: 'customer' });

Guide.hasMany(Booking, { foreignKey: 'guide_id', as: 'bookings' });
Booking.belongsTo(Guide, { foreignKey: 'guide_id', as: 'guide' });

Booking.hasMany(CashFlow, { foreignKey: 'booking_id', as: 'cash_flows' });
CashFlow.belongsTo(Booking, { foreignKey: 'booking_id', as: 'booking' });

User.hasMany(CashFlow, { foreignKey: 'created_by', as: 'cash_flows' });
CashFlow.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

User.hasMany(ActivityLog, { foreignKey: 'user_id', as: 'activity_logs' });
ActivityLog.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Booking.hasMany(BookingPayment, { foreignKey: 'booking_id', as: 'payments' });
BookingPayment.belongsTo(Booking, { foreignKey: 'booking_id', as: 'booking' });

User.hasMany(BookingPayment, { foreignKey: 'recorded_by', as: 'recorded_payments' });
BookingPayment.belongsTo(User, { foreignKey: 'recorded_by', as: 'recorder' });

module.exports = {
  sequelize,
  Role,
  User,
  TourPackage,
  Schedule,
  Guide,
  Customer,
  Booking,
  CashFlow,
  AppSetting,
  ActivityLog,
  BookingPayment,
  PromoCode,
  Testimonial,
  Faq
};

