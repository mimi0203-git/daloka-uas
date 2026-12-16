const baseTypeDefs = require('./types/base.typeDefs');
const authTypeDefs = require('./types/auth.typeDefs');
const packageTypeDefs = require('./types/package.typeDefs');
const guideCustomerTypeDefs = require('./types/guideCustomer.typeDefs');
const bookingTypeDefs = require('./types/booking.typeDefs');
const financeTypeDefs = require('./types/finance.typeDefs');
const trashTypeDefs = require('./types/trash.typeDefs');

module.exports = [
  baseTypeDefs,
  authTypeDefs,
  packageTypeDefs,
  guideCustomerTypeDefs,
  bookingTypeDefs,
  financeTypeDefs,
  trashTypeDefs
];
