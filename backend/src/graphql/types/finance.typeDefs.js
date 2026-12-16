const financeTypeDefs = `#graphql
  type CashFlow {
    id: ID!
    type: String!
    amount: Float!
    description: String!
    transaction_date: String!
    booking_id: ID
    created_by: ID
    booking: Booking
    creator: User
    createdAt: String
    updatedAt: String
  }

  type CashFlowSummary {
    totalMasuk: Float!
    totalKeluar: Float!
    saldoBersih: Float!
    count: Int!
  }

  type AppSetting {
    id: ID!
    company_name: String!
    whatsapp_number: String!
    company_address: String
    company_email: String
    instagram_url: String
    invoice_footer: String
  }

  type DashboardStats {
    totalBookings: Int!
    totalRevenue: Float!
    totalIncome: Float!
    totalExpense: Float!
    saldoBersih: Float!
    totalReadySchedules: Int!
    totalCustomers: Int!
    recentBookings: [Booking]
    upcomingSchedules: [Schedule]
  }

  extend type Query {
    cashFlows(startDate: String, endDate: String, search: String): [CashFlow]
    cashFlowSummary(startDate: String, endDate: String): CashFlowSummary
    dashboardStats(startDate: String, endDate: String): DashboardStats
    appSetting: AppSetting
  }

  extend type Mutation {
    createCashFlow(
      type: String!
      amount: Float!
      description: String!
      transaction_date: String
      booking_id: ID
    ): CashFlow

    deleteCashFlow(id: ID!): Boolean

    updateAppSetting(
      company_name: String
      whatsapp_number: String
      company_address: String
      company_email: String
      instagram_url: String
      invoice_footer: String
    ): AppSetting
  }
`;

module.exports = financeTypeDefs;

