const express = require('express');

module.exports = (redisClient) => {
  const router = express.Router();

  // Simulate expensive database operation
  const simulateExpensiveOperation = async (userId) => {
    // Simulate database query delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Simulate complex data processing
    const userData = {
      id: userId,
      name: `User ${userId}`,
      email: `user${userId}@example.com`,
      profile: {
        bio: `This is user ${userId}'s bio`,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`,
        joinDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
        lastActive: new Date().toISOString()
      },
      stats: {
        posts: Math.floor(Math.random() * 100),
        followers: Math.floor(Math.random() * 1000),
        following: Math.floor(Math.random() * 500)
      },
      preferences: {
        theme: ['light', 'dark'][Math.floor(Math.random() * 2)],
        notifications: Math.random() > 0.5,
        language: ['en', 'es', 'fr'][Math.floor(Math.random() * 3)]
      }
    };
    
    return userData;
  };

  // GET /api/cache/stats - Get cache statistics
  router.get('/stats', async (req, res) => {
    try {
      // Get all cache keys
      const cacheKeys = await redisClient.keys('cache:*');
      
      // Get cache info
      const info = await redisClient.info('memory');
      const memoryInfo = info.split('\n').reduce((acc, line) => {
        if (line.includes(':')) {
          const [key, value] = line.split(':');
          acc[key.trim()] = value.trim();
        }
        return acc;
      }, {});
      
      // Get TTL for some cache keys
      const ttlInfo = {};
      for (const key of cacheKeys.slice(0, 10)) { // Limit to first 10 keys
        const ttl = await redisClient.ttl(key);
        ttlInfo[key] = ttl === -1 ? 'No expiration' : `${ttl} seconds`;
      }
      
      res.json({
        message: 'Cache Statistics',
        stats: {
          totalCacheKeys: cacheKeys.length,
          cacheKeys: cacheKeys.slice(0, 20), // Show first 20 keys
          memoryUsage: {
            usedMemory: memoryInfo.used_memory_human,
            usedMemoryPeak: memoryInfo.used_memory_peak_human,
            maxMemory: memoryInfo.maxmemory_human
          },
          sampleTTLs: ttlInfo
        }
      });
    } catch (error) {
      console.error('Cache stats error:', error);
      res.status(500).json({ error: 'Failed to get cache statistics', details: error.message });
    }
  });

  // GET /api/cache/performance - Performance comparison demo
  router.get('/performance', async (req, res) => {
    try {
      const testKey = 'performance-test';
      const cacheKey = `cache:${testKey}`;
      
      // Clear any existing cache
      await redisClient.del(cacheKey);
      
      // Test 1: Without cache (simulate database call)
      const startWithoutCache = Date.now();
      const dataWithoutCache = await simulateExpensiveOperation(testKey);
      const timeWithoutCache = Date.now() - startWithoutCache;
      
      // Test 2: With cache (first call - cache miss)
      const startWithCacheMiss = Date.now();
      const cachedDataMiss = await redisClient.get(cacheKey);
      if (!cachedDataMiss) {
        const dataMiss = await simulateExpensiveOperation(testKey);
        await redisClient.setEx(cacheKey, 300, JSON.stringify(dataMiss));
      }
      const timeWithCacheMiss = Date.now() - startWithCacheMiss;
      
      // Test 3: With cache (second call - cache hit)
      const startWithCacheHit = Date.now();
      const cachedDataHit = await redisClient.get(cacheKey);
      const timeWithCacheHit = Date.now() - startWithCacheHit;
      
      res.json({
        message: 'Performance Comparison',
        explanation: 'This demonstrates the performance benefits of caching',
        results: {
          withoutCache: {
            time: `${timeWithoutCache}ms`,
            description: 'Direct database call'
          },
          withCacheMiss: {
            time: `${timeWithCacheMiss}ms`,
            description: 'Cache miss - data fetched and cached'
          },
          withCacheHit: {
            time: `${timeWithCacheHit}ms`,
            description: 'Cache hit - data retrieved from Redis',
            improvement: `${Math.round((timeWithoutCache - timeWithCacheHit) / timeWithoutCache * 100)}% faster`
          }
        },
        conclusion: 'Caching can provide significant performance improvements, especially for frequently accessed data'
      });
    } catch (error) {
      console.error('Performance test error:', error);
      res.status(500).json({ error: 'Failed to run performance test', details: error.message });
    }
  });

  // GET /api/cache/:key - Get cached data or fetch from "database"
  router.get('/:key', async (req, res) => {
    try {
      const { key } = req.params;
      const cacheKey = `cache:user:${key}`;
      
      const startTime = Date.now();
      
      // Try to get from cache first
      const cachedData = await redisClient.get(cacheKey);
      
      if (cachedData) {
        // Cache hit - return cached data
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        res.json({
          message: 'Data retrieved from cache',
          source: 'cache',
          responseTime: `${responseTime}ms`,
          data: JSON.parse(cachedData),
          cacheInfo: {
            key: cacheKey,
            hit: true
          }
        });
      } else {
        // Cache miss - fetch from "database"
        console.log(`Cache miss for key: ${cacheKey}`);
        
        const data = await simulateExpensiveOperation(key);
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        // Store in cache with 5 minute expiration
        await redisClient.setEx(cacheKey, 300, JSON.stringify(data));
        
        res.json({
          message: 'Data fetched from database and cached',
          source: 'database',
          responseTime: `${responseTime}ms`,
          data,
          cacheInfo: {
            key: cacheKey,
            hit: false,
            cached: true,
            expiresIn: '5 minutes'
          }
        });
      }
    } catch (error) {
      console.error('Cache get error:', error);
      res.status(500).json({ error: 'Failed to get cached data', details: error.message });
    }
  });

  // POST /api/cache - Set cache data manually
  router.post('/', async (req, res) => {
    try {
      const { key, data, ttl = 300 } = req.body;
      
      if (!key || !data) {
        return res.status(400).json({ error: 'Key and data are required' });
      }

      const cacheKey = `cache:${key}`;
      await redisClient.setEx(cacheKey, ttl, JSON.stringify(data));
      
      res.json({
        message: 'Data cached successfully',
        key: cacheKey,
        ttl: `${ttl} seconds`,
        data
      });
    } catch (error) {
      console.error('Cache set error:', error);
      res.status(500).json({ error: 'Failed to cache data', details: error.message });
    }
  });

  // DELETE /api/cache/:key - Invalidate cache
  router.delete('/:key', async (req, res) => {
    try {
      const { key } = req.params;
      const cacheKey = `cache:${key}`;
      
      const result = await redisClient.del(cacheKey);
      
      res.json({
        message: result === 1 ? 'Cache invalidated successfully' : 'Cache key not found',
        key: cacheKey,
        deleted: result === 1
      });
    } catch (error) {
      console.error('Cache delete error:', error);
      res.status(500).json({ error: 'Failed to invalidate cache', details: error.message });
    }
  });

  // POST /api/cache/warmup - Warm up cache with multiple entries
  router.post('/warmup', async (req, res) => {
    try {
      const { count = 10 } = req.body;
      const results = [];
      
      for (let i = 1; i <= count; i++) {
        const data = await simulateExpensiveOperation(i);
        const cacheKey = `cache:user:${i}`;
        await redisClient.setEx(cacheKey, 300, JSON.stringify(data));
        results.push({ key: cacheKey, userId: i });
      }
      
      res.json({
        message: `Cache warmed up with ${count} entries`,
        entries: results,
        expiresIn: '5 minutes'
      });
    } catch (error) {
      console.error('Cache warmup error:', error);
      res.status(500).json({ error: 'Failed to warm up cache', details: error.message });
    }
  });

  return router;
};