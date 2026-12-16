const authTypeDefs = `#graphql
  type Role {
    id: ID!
    name: String!
    description: String
    permissions: String!
    createdAt: String
    updatedAt: String
  }

  type User {
    id: ID!
    role_id: ID!
    name: String!
    username: String!
    is_active: Boolean!
    role: Role
    createdAt: String
    updatedAt: String
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  extend type Query {
    me: User
    roles: [Role]
    role(id: ID!): Role
    users: [User]
    user(id: ID!): User
  }

  extend type Mutation {
    login(username: String!, password: String!): AuthPayload

    createRole(name: String!, description: String, permissions: String!): Role
    updateRole(id: ID!, name: String, description: String, permissions: String): Role
    deleteRole(id: ID!): Boolean

    createUser(
      name: String!
      username: String!
      password: String!
      role_id: ID!
      is_active: Boolean
    ): User

    updateUser(
      id: ID!
      name: String
      username: String
      password: String
      role_id: ID
      is_active: Boolean
    ): User

    deleteUser(id: ID!): Boolean
  }
`;

module.exports = authTypeDefs;

