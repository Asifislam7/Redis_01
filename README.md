# Redis Learning Project

A comprehensive hands-on project to understand Redis and its role in modern web applications. This project demonstrates Redis core concepts through practical examples that you'll encounter in real-world system design.

## 🎯 Learning Objectives

By completing this project, you'll understand:

- **Redis Fundamentals**: Core data types and operations
- **Caching Strategies**: How Redis improves application performance
- **Session Management**: Scalable user session handling
- **Real-time Features**: Pub/Sub and Streams for live data
- **Rate Limiting**: Protecting APIs from abuse
- **System Design**: How Redis fits into web application architecture
- **Performance Optimization**: When and why to use Redis vs traditional databases

## 🚀 Quick Start

### Prerequisites

1. **Install Redis Server**:
   ```bash
   # macOS (using Homebrew)
   brew install redis
   
   # Start Redis server
   redis-server
   
   # Or start as a service
   brew services start redis
   ```

2. **Install Node.js dependencies**:
   ```bash
   npm install
   ```

### Running the Project

```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start

# Run tests
npm test
```

## 📚 Redis Concepts Covered

### 1. Basic Operations (`/api/basic`)
- **SET/GET**: Storing and retrieving key-value pairs
- **TTL**: Time-to-live for automatic expiration
- **EXISTS**: Checking key existence
- **INCR**: Atomic counters
- **MSET/MGET**: Batch operations for performance

### 2. Data Structures (`/api/data-structures`)
- **Lists**: Ordered collections (queues, stacks, timelines)
- **Sets**: Unique collections with set operations
- **Hashes**: Field-value pairs (objects, user profiles)
- **Sorted Sets**: Ranked collections (leaderboards, priority queues)

### 3. Caching (`/api/cache`)
- **Cache-aside Pattern**: Application-managed caching
- **Performance Benefits**: Response time improvements
- **Cache Invalidation**: Managing stale data
- **TTL Strategies**: Automatic cache expiration

### 4. Session Management (`/api/session`)
- **Distributed Sessions**: Scalable session storage
- **Session Security**: Secure session handling
- **Multi-device Support**: Managing multiple sessions per user
- **Session Analytics**: Tracking active sessions

### 5. Publish/Subscribe (`/api/message`)
- **Event-driven Architecture**: Decoupled communication
- **Real-time Messaging**: Live updates and notifications
- **Channel Management**: Organizing message streams
- **Broadcasting**: One-to-many communication

### 6. Rate Limiting (`/api/rate-limit`)
- **Fixed Window**: Simple time-based limiting
- **Sliding Window**: More accurate rate control
- **Token Bucket**: Burst-friendly limiting
- **API Protection**: Preventing abuse and ensuring fair usage

### 7. Redis Streams (`/api/streams`)
- **Event Sourcing**: Append-only event logs
- **Consumer Groups**: Scalable message processing
- **Real-time Analytics**: Live data processing
- **Audit Trails**: Complete activity logging

## 🔧 API Endpoints

### Basic Operations
- `GET /api/basic` - Demonstrate basic Redis operations
- `POST /api/basic/set` - Set custom key-value pairs
- `GET /api/basic/get/:key` - Get specific key
- `DELETE /api/basic/:key` - Delete key

### Data Structures
- `GET /api/data-structures` - Demo all data structures
- `POST /api/data-structures/list` - Add to list
- `POST /api/data-structures/set` - Add to set
- `POST /api/data-structures/hash` - Set hash field
- `POST /api/data-structures/sorted-set` - Add to sorted set

### Caching
- `GET /api/cache/:key` - Get cached data (with performance demo)
- `POST /api/cache` - Set cache data
- `DELETE /api/cache/:key` - Invalidate cache
- `GET /api/cache/stats` - Cache statistics
- `GET /api/cache/performance` - Performance comparison
- `POST /api/cache/warmup` - Warm up cache

### Session Management
- `POST /api/session/login` - Login and create session
- `GET /api/session/me` - Get current session
- `POST /api/session/logout` - Logout and destroy session
- `GET /api/session/sessions` - Get user's active sessions
- `DELETE /api/session/sessions/:id` - Terminate specific session
- `GET /api/session/stats` - Session statistics
- `POST /api/session/refresh` - Refresh session TTL

### Pub/Sub Messaging
- `POST /api/message/publish` - Publish message to channel
- `POST /api/message/subscribe` - Subscribe to channel
- `GET /api/message/channels` - List active channels
- `GET /api/message/subscribers/:id` - Get subscriber messages
- `POST /api/message/broadcast` - Broadcast to multiple channels
- `GET /api/message/demo` - Pub/Sub demo
- `DELETE /api/message/unsubscribe/:id` - Unsubscribe
- `GET /api/message/stats` - Pub/Sub statistics

### Rate Limiting
- `GET /api/rate-limit` - Test rate limiting
- `GET /api/rate-limit/demo` - Demo all algorithms
- `POST /api/rate-limit/reset` - Reset rate limits
- `GET /api/rate-limit/stats` - Rate limiting statistics

### Redis Streams
- `POST /api/streams/add` - Add event to stream
- `GET /api/streams/read/:stream` - Read from stream
- `GET /api/streams/range/:stream` - Get range of messages
- `POST /api/streams/group/create` - Create consumer group
- `POST /api/streams/group/read` - Read from consumer group
- `POST /api/streams/group/ack` - Acknowledge messages
- `GET /api/streams/info/:stream` - Stream information
- `GET /api/streams/groups/:stream` - Consumer groups
- `GET /api/streams/demo` - Streams demo
- `DELETE /api/streams/:stream` - Delete stream
- `GET /api/streams/stats` - Streams statistics

## 🏗️ System Design Insights

### When to Use Redis

**✅ Perfect for:**
- Caching frequently accessed data
- Session storage in distributed systems
- Real-time features (chat, notifications)
- Rate limiting and API protection
- Leaderboards and rankings
- Pub/Sub messaging systems
- Event sourcing and audit logs

**❌ Not ideal for:**
- Primary database for complex queries
- Large binary data storage
- ACID transactions across multiple keys
- Complex relational data

### Architecture Patterns

1. **Cache-Aside Pattern**: Application manages cache lifecycle
2. **Write-Through Caching**: Cache and database updated together
3. **Event-Driven Architecture**: Pub/Sub for decoupled services
4. **CQRS**: Command Query Responsibility Segregation with Redis
5. **Microservices Communication**: Redis as message broker

### Performance Considerations

- **Memory Usage**: Redis stores everything in RAM
- **Persistence**: Configure RDB/AOF for durability
- **Clustering**: Redis Cluster for horizontal scaling
- **Monitoring**: Track memory usage and hit rates
- **TTL Management**: Prevent memory leaks with proper expiration

## 🧪 Testing

Run the comprehensive test suite:

```bash
npm test
```

This will test all Redis features and demonstrate their functionality.

## 📖 Additional Resources

- [Redis Documentation](https://redis.io/documentation)
- [Redis Commands Reference](https://redis.io/commands)
- [Redis Data Types Tutorial](https://redis.io/topics/data-types-intro)
- [Redis Persistence](https://redis.io/topics/persistence)
- [Redis Clustering](https://redis.io/topics/cluster-tutorial)

## 🤝 Contributing

Feel free to extend this project with additional Redis features:
- Redis Modules (RediSearch, RedisJSON)
- Redis Cluster setup
- Redis Sentinel for high availability
- Advanced caching strategies
- Redis-based job queues

---

**Happy Learning!** 🎉 This project will give you a solid foundation in Redis and prepare you for system design interviews and real-world applications.
