const bookingTypeDefs = `#graphql
  type Booking {
    id: ID!
    booking_code: String!
    booking_date: String!
    participant_count: Int!
    total_cost: Float!
    dp_amount: Float!
    additional_cost: Float!
    additional_cost_note: String
    remaining_balance: Float!
    payment_method: String!
    payment_status: String!
    booking_status: String!
    customer_id: ID!
    package_id: ID!
    schedule_id: ID!
    custom_schedule_date: String
    custom_start_time: String
    custom_end_time: String
    reschedule_note: String
    guide_id: ID
    customer: Customer
    package: TourPackage
    schedule: Schedule
    guide: Guide
    cash_flows: [CashFlow]
    createdAt: String
    updatedAt: String
  }

  input BookingInput {
    customer_name: String!
    whatsapp_number: String!
    customer_id: ID
    package_id: ID!
    schedule_id: ID!
    custom_schedule_date: String
    custom_start_time: String
    custom_end_time: String
    reschedule_note: String
    guide_id: ID
    participant_count: Int!
    dp_amount: Float
    payment_method: String!
    payment_status: String
    booking_status: String
    additional_cost: Float
    additional_cost_note: String
  }

  extend type Query {
    bookings(
      search: String
      startDate: String
      endDate: String
      status: String
      paymentStatus: String
    ): [Booking]
    booking(id: ID!): Booking
    bookingByCode(code: String!): Booking
  }

  extend type Mutation {
    createBooking(input: BookingInput!): Booking

    updateBooking(
      id: ID!
      participant_count: Int
      guide_id: ID
      payment_method: String
      payment_status: String
      booking_status: String
      dp_amount: Float
      additional_cost: Float
      additional_cost_note: String
    ): Booking

    addAdditionalCost(id: ID!, additional_cost: Float!, additional_cost_note: String): Booking
    rescheduleBooking(id: ID!, schedule_id: ID!): Booking
    deleteBooking(id: ID!): Boolean
  }
`;

module.exports = bookingTypeDefs;

