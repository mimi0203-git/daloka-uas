const guideCustomerTypeDefs = `#graphql
  type Guide {
    id: ID!
    guide_name: String!
    phone: String!
    status: String!
    createdAt: String
    updatedAt: String
  }

  type Customer {
    id: ID!
    customer_name: String!
    whatsapp_number: String!
    bookings: [Booking]
    createdAt: String
    updatedAt: String
  }

  extend type Query {
    guides(status: String): [Guide]
    customers: [Customer]
    customer(id: ID!): Customer
  }

  extend type Mutation {
    createGuide(
      guide_name: String!
      phone: String!
      status: String
    ): Guide

    updateGuide(
      id: ID!
      guide_name: String
      phone: String
      status: String
    ): Guide

    deleteGuide(id: ID!): Boolean

    createCustomer(
      customer_name: String!
      whatsapp_number: String!
    ): Customer

    updateCustomer(
      id: ID!
      customer_name: String!
      whatsapp_number: String!
    ): Customer

    deleteCustomer(id: ID!): Boolean
  }
`;

module.exports = guideCustomerTypeDefs;

