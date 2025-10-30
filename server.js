require('dotenv').config();
const express = require('express');
const cors = require('cors');
const redis = require('redis');
const session = require('express-session');
const RedisStore = require('connect-redis').default;

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Redis client setup
const redisClient = redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || undefined
});

redisClient.on('error', (err) => {
  console.error('Redis Client Error:', err);
});

redisClient.on('connect', () => {
  console.log('✅ Connected to Redis');
});

// Connect to Redis
redisClient.connect();

// Session configuration with Redis store
app.use(session({
  store: new RedisStore({ client: redisClient }),
  secret: process.env.SESSION_SECRET || 'your-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // Set to true in production with HTTPS
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Import route modules
const basicRoutes = require('./routes/basic');
const dataStructureRoutes = require('./routes/dataStructures');
const cacheRoutes = require('./routes/cache');
const sessionRoutes = require('./routes/session');
const pubsubRoutes = require('./routes/pubsub');
const rateLimitRoutes = require('./routes/rateLimit');
const streamsRoutes = require('./routes/streams');

// Use routes
app.use('/api/basic', basicRoutes(redisClient));
app.use('/api/data-structures', dataStructureRoutes(redisClient));
app.use('/api/cache', cacheRoutes(redisClient));
app.use('/api/session', sessionRoutes(redisClient));
app.use('/api/message', pubsubRoutes(redisClient));
app.use('/api/rate-limit', rateLimitRoutes(redisClient));
app.use('/api/streams', streamsRoutes(redisClient));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    redis: redisClient.isOpen ? 'Connected' : 'Disconnected',
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Redis Learning Project',
    endpoints: [
      'GET /health - Health check',
      'GET /api/basic - Basic Redis operations',
      'GET /api/data-structures - Redis data structures',
      'GET /api/cache/:key - Caching example',
      'POST /api/cache - Set cache data',
      'GET /api/session - Session management',
      'POST /api/message - Pub/Sub messaging',
      'GET /api/rate-limit - Rate limiting',
      'GET /api/streams - Redis Streams'
    ]
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📚 Redis Learning Project - Explore the endpoints!`);
});
