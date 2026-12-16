const baseTypeDefs = `#graphql
  scalar Date

  type Query {
    _empty: String
  }

  type Mutation {
    _empty: String
  }
`;

module.exports = baseTypeDefs;

