const trashTypeDefs = `#graphql
  type TrashTableSummary {
    key: String!
    labelId: String!
    labelEn: String!
    module: String!
    deletedCount: Int!
    canRestore: Boolean!
    canForceDelete: Boolean!
  }

  type TrashRecord {
    id: ID!
    label: String!
    deleted_at: String!
    data: String!
  }

  extend type Query {
    trashTables: [TrashTableSummary]
    trashRecords(table: String!, search: String, limit: Int): [TrashRecord]
  }

  extend type Mutation {
    restoreRecord(table: String!, id: ID!): TrashRecord
    restoreAllRecords(table: String!): Int
    forceDeleteRecord(table: String!, id: ID!): Boolean
  }
`;

module.exports = trashTypeDefs;
