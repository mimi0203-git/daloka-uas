const authResolvers = require('./resolvers/auth.resolvers');
const packageResolvers = require('./resolvers/package.resolvers');
const guideCustomerResolvers = require('./resolvers/guideCustomer.resolvers');
const bookingResolvers = require('./resolvers/booking.resolvers');
const financeResolvers = require('./resolvers/finance.resolvers');
const trashResolvers = require('./resolvers/trash.resolvers');

const modules = [
  authResolvers,
  packageResolvers,
  guideCustomerResolvers,
  bookingResolvers,
  financeResolvers,
  trashResolvers
];

const resolvers = {
  Query: {},
  Mutation: {}
};

for (const mod of modules) {
  for (const [key, val] of Object.entries(mod)) {
    if (key === 'Query') {
      Object.assign(resolvers.Query, val);
    } else if (key === 'Mutation') {
      Object.assign(resolvers.Mutation, val);
    } else {
      resolvers[key] = val;
    }
  }
}

module.exports = resolvers;
