const packageTypeDefs = `#graphql
  type TourPackage {
    id: ID!
    package_name: String!
    price: Float!
    description: String!
    visit_list: String!
    included_amenities: String
    image_url: String
    is_published: Boolean!
    schedules: [Schedule]
    createdAt: String
    updatedAt: String
  }

  type Schedule {
    id: ID!
    package_id: ID!
    schedule_date: String!
    start_time: String!
    end_time: String!
    status: String!
    package: TourPackage
    createdAt: String
    updatedAt: String
  }

  extend type Query {
    tourPackages(isPublishedOnly: Boolean): [TourPackage]
    tourPackage(id: ID!): TourPackage
    schedules(status: String, packageId: ID): [Schedule]
    readySchedules: [Schedule]
  }

  extend type Mutation {
    createPackage(
      package_name: String!
      price: Float!
      description: String!
      visit_list: String!
      included_amenities: String
      image_url: String
      is_published: Boolean
    ): TourPackage

    updatePackage(
      id: ID!
      package_name: String
      price: Float
      description: String
      visit_list: String
      included_amenities: String
      image_url: String
      is_published: Boolean
    ): TourPackage

    deletePackage(id: ID!): Boolean

    createSchedule(
      package_id: ID!
      schedule_date: String!
      start_time: String!
      end_time: String!
      status: String
    ): Schedule

    updateSchedule(
      id: ID!
      package_id: ID
      schedule_date: String
      start_time: String
      end_time: String
      status: String
    ): Schedule

    deleteSchedule(id: ID!): Boolean
  }
`;

module.exports = packageTypeDefs;

