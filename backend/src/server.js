const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@apollo/server/express4');
const jwt = require('jsonwebtoken');

dotenv.config();

const { DataTypes } = require('sequelize');
const { sequelize, User, Role } = require('./models');
const typeDefs = require('./graphql/typeDefs');
const resolvers = require('./graphql/resolvers');
const apiRoutes = require('./routes/api');
const { JWT_SECRET } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS and JSON parsing
app.use(cors({
  origin: '*',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded static files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// REST Routes
app.use('/api', apiRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Daloka Travel Agent API',
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.json({
    message: 'Selamat datang di API Sistem Informasi Manajemen Travel Agent Daloka.',
    graphqlEndpoint: '/graphql',
    apiDocumentation: '/api/public/packages'
  });
});

// Setup Apollo Server
async function startServer() {
  const apolloServer = new ApolloServer({
    typeDefs,
    resolvers,
    formatError: (error) => {
      console.error('GraphQL Error:', error.message);
      return {
        message: error.message,
        path: error.path
      };
    }
  });

  await apolloServer.start();

  // Attach Apollo GraphQL middleware with Auth context
  app.use(
    '/graphql',
    expressMiddleware(apolloServer, {
      context: async ({ req }) => {
        const authHeader = req.headers.authorization || '';
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
        let user = null;

        if (token) {
          try {
            const decoded = jwt.verify(token, JWT_SECRET);
            user = await User.findByPk(decoded.id, {
              include: [{ model: Role, as: 'role' }]
            });
          } catch (err) {
            // invalid token, user remains null
          }
        }

        return { user };
      }
    })
  );

  // Sync DB and Listen
  try {
    await sequelize.authenticate();
    console.log('✅ MySQL Database connected successfully via Sequelize.');

    // sync models without altering existing data if already present
    await sequelize.sync();
    // ensure new optional columns and soft-delete columns exist on pre-existing tables
    const queryInterface = sequelize.getQueryInterface();
    const tourPkgCols = await queryInterface.describeTable('tour_packages');
    if (!tourPkgCols.included_amenities) {
      await queryInterface.addColumn('tour_packages', 'included_amenities', {
        type: DataTypes.TEXT,
        allowNull: true
      });
    }
    const appSettingsCols = await queryInterface.describeTable('app_settings');
    if (!appSettingsCols.instagram_url) {
      await queryInterface.addColumn('app_settings', 'instagram_url', {
        type: DataTypes.STRING(255),
        allowNull: true
      });
    }
    const bookingCols = await queryInterface.describeTable('bookings');
    if (!bookingCols.custom_schedule_date) {
      await queryInterface.addColumn('bookings', 'custom_schedule_date', {
        type: DataTypes.DATEONLY,
        allowNull: true
      });
    }
    if (!bookingCols.custom_start_time) {
      await queryInterface.addColumn('bookings', 'custom_start_time', {
        type: DataTypes.TIME,
        allowNull: true
      });
    }
    if (!bookingCols.custom_end_time) {
      await queryInterface.addColumn('bookings', 'custom_end_time', {
        type: DataTypes.TIME,
        allowNull: true
      });
    }
    if (!bookingCols.reschedule_note) {
      await queryInterface.addColumn('bookings', 'reschedule_note', {
        type: DataTypes.STRING(255),
        allowNull: true
      });
    }
    for (const model of Object.values(sequelize.models)) {
      const tableName = model.getTableName();
      const cols = await queryInterface.describeTable(tableName);
      if (!cols.deleted_at) {
        await queryInterface.addColumn(tableName, 'deleted_at', {
          type: DataTypes.DATE,
          allowNull: true
        });
      }
    }
    console.log('✅ Sequelize models synchronized (with soft-delete columns).');

    app.listen(PORT, () => {
      console.log(`🚀 Daloka Travel Backend Server is running on http://localhost:${PORT}`);
      console.log(`📡 GraphQL Endpoint available at http://localhost:${PORT}/graphql`);
      console.log(`🌐 Public REST API available at http://localhost:${PORT}/api/public/packages`);
    });
  } catch (error) {
    console.error('❌ Unable to connect to MySQL database:', error.message);
  }
}

startServer();

