const express = require('express');

module.exports = (redisClient) => {
  const router = express.Router();

  // Rate limiting algorithms implementation

  // 1. Fixed Window Counter
  const fixedWindowRateLimit = async (key, limit, windowSize) => {
    const now = Math.floor(Date.now() / 1000);
    const window = Math.floor(now / windowSize);
    const windowKey = `rate_limit:fixed:${key}:${window}`;
    
    const current = await redisClient.incr(windowKey);
    
    if (current === 1) {
      await redisClient.expire(windowKey, windowSize);
    }
    
    return {
      allowed: current <= limit,
      remaining: Math.max(0, limit - current),
      resetTime: (window + 1) * windowSize * 1000,
      current
    };
  };

  // 2. Sliding Window Counter
  const slidingWindowRateLimit = async (key, limit, windowSize) => {
    const now = Date.now();
    const windowStart = now - (windowSize * 1000);
    
    // Remove old entries
    await redisClient.zRemRangeByScore(`rate_limit:sliding:${key}`, 0, windowStart);
    
    // Count current requests
    const current = await redisClient.zCard(`rate_limit:sliding:${key}`);
    
    if (current < limit) {
      // Add current request
      await redisClient.zAdd(`rate_limit:sliding:${key}`, {
        score: now,
        value: `${now}-${Math.random()}`
      });
      
      // Set expiration
      await redisClient.expire(`rate_limit:sliding:${key}`, windowSize);
      
      return {
        allowed: true,
        remaining: limit - current - 1,
        resetTime: now + (windowSize * 1000),
        current: current + 1
      };
    } else {
      return {
        allowed: false,
        remaining: 0,
        resetTime: now + (windowSize * 1000),
        current
      };
    }
  };

  // 3. Token Bucket
  const tokenBucketRateLimit = async (key, capacity, refillRate, refillPeriod) => {
    const now = Date.now();
    const bucketKey = `rate_limit:bucket:${key}`;
    
    // Get current bucket state
    const bucketData = await redisClient.hGetAll(bucketKey);
    
    let tokens = parseFloat(bucketData.tokens || capacity);
    let lastRefill = parseInt(bucketData.lastRefill || now);
    
    // Calculate tokens to add based on time passed
    const timePassed = now - lastRefill;
    const tokensToAdd = (timePassed / refillPeriod) * refillRate;
    
    tokens = Math.min(capacity, tokens + tokensToAdd);
    lastRefill = now;
    
    if (tokens >= 1) {
      tokens -= 1;
      
      // Update bucket state
      await redisClient.hSet(bucketKey, {
        tokens: tokens.toString(),
        lastRefill: lastRefill.toString()
      });
      
      await redisClient.expire(bucketKey, Math.ceil(capacity / refillRate * refillPeriod / 1000));
      
      return {
        allowed: true,
        remaining: Math.floor(tokens),
        resetTime: now + (refillPeriod * (1 - tokens)),
        current: capacity - Math.floor(tokens)
      };
    } else {
      return {
        allowed: false,
        remaining: 0,
        resetTime: now + (refillPeriod * (1 - tokens)),
        current: capacity - Math.floor(tokens)
      };
    }
  };

  // GET /api/rate-limit - Test rate limiting
  router.get('/', async (req, res) => {
    try {
      const clientId = req.ip || 'unknown';
      const algorithm = req.query.algorithm || 'fixed';
      const limit = parseInt(req.query.limit) || 10;
      const windowSize = parseInt(req.query.window) || 60; // seconds
      
      let result;
      
      switch (algorithm) {
        case 'fixed':
          result = await fixedWindowRateLimit(clientId, limit, windowSize);
          break;
        case 'sliding':
          result = await slidingWindowRateLimit(clientId, limit, windowSize);
          break;
        case 'bucket':
          result = await tokenBucketRateLimit(clientId, limit, 1, 1000); // 1 token per second
          break;
        default:
          return res.status(400).json({ error: 'Invalid algorithm. Use: fixed, sliding, or bucket' });
      }
      
      const response = {
        message: 'Rate limit check completed',
        algorithm,
        clientId,
        limit,
        windowSize: algorithm === 'bucket' ? '1000ms' : `${windowSize}s`,
        result
      };
      
      // Add rate limit headers
      res.set({
        'X-RateLimit-Limit': limit.toString(),
        'X-RateLimit-Remaining': result.remaining.toString(),
        'X-RateLimit-Reset': new Date(result.resetTime).toISOString()
      });
      
      if (!result.allowed) {
        res.status(429).json({
          ...response,
          error: 'Rate limit exceeded'
        });
      } else {
        res.json(response);
      }
    } catch (error) {
      console.error('Rate limit error:', error);
      res.status(500).json({ error: 'Rate limit check failed', details: error.message });
    }
  });

  // GET /api/rate-limit/demo - Demo all rate limiting algorithms
  router.get('/demo', async (req, res) => {
    try {
      const clientId = 'demo-client';
      const limit = 5;
      const windowSize = 60;
      
      const results = {};
      
      // Test Fixed Window
      results.fixedWindow = [];
      for (let i = 0; i < 7; i++) {
        const result = await fixedWindowRateLimit(`${clientId}-fixed`, limit, windowSize);
        results.fixedWindow.push({
          request: i + 1,
          allowed: result.allowed,
          remaining: result.remaining,
          current: result.current
        });
      }
      
      // Test Sliding Window
      results.slidingWindow = [];
      for (let i = 0; i < 7; i++) {
        const result = await slidingWindowRateLimit(`${clientId}-sliding`, limit, windowSize);
        results.slidingWindow.push({
          request: i + 1,
          allowed: result.allowed,
          remaining: result.remaining,
          current: result.current
        });
      }
      
      // Test Token Bucket
      results.tokenBucket = [];
      for (let i = 0; i < 7; i++) {
        const result = await tokenBucketRateLimit(`${clientId}-bucket`, limit, 1, 1000);
        results.tokenBucket.push({
          request: i + 1,
          allowed: result.allowed,
          remaining: result.remaining,
          current: result.current
        });
        // Small delay to show token refill
        if (i < 6) await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      res.json({
        message: 'Rate Limiting Algorithms Demo',
        explanation: {
          fixedWindow: 'Counts requests in fixed time windows. Simple but can allow bursts at window boundaries.',
          slidingWindow: 'Counts requests in a sliding time window. More accurate but uses more memory.',
          tokenBucket: 'Maintains a bucket of tokens that refill over time. Allows bursts up to bucket capacity.'
        },
        limit,
        windowSize: '60 seconds',
        results
      });
    } catch (error) {
      console.error('Rate limit demo error:', error);
      res.status(500).json({ error: 'Rate limit demo failed', details: error.message });
    }
  });

  // POST /api/rate-limit/reset - Reset rate limit for a client
  router.post('/reset', async (req, res) => {
    try {
      const { clientId, algorithm = 'all' } = req.body;
      
      if (!clientId) {
        return res.status(400).json({ error: 'Client ID is required' });
      }
      
      const deletedKeys = [];
      
      if (algorithm === 'all' || algorithm === 'fixed') {
        const fixedKeys = await redisClient.keys(`rate_limit:fixed:${clientId}*`);
        if (fixedKeys.length > 0) {
          await redisClient.del(fixedKeys);
          deletedKeys.push(...fixedKeys);
        }
      }
      
      if (algorithm === 'all' || algorithm === 'sliding') {
        const slidingKeys = await redisClient.keys(`rate_limit:sliding:${clientId}*`);
        if (slidingKeys.length > 0) {
          await redisClient.del(slidingKeys);
          deletedKeys.push(...slidingKeys);
        }
      }
      
      if (algorithm === 'all' || algorithm === 'bucket') {
        const bucketKeys = await redisClient.keys(`rate_limit:bucket:${clientId}*`);
        if (bucketKeys.length > 0) {
          await redisClient.del(bucketKeys);
          deletedKeys.push(...bucketKeys);
        }
      }
      
      res.json({
        message: 'Rate limit reset successfully',
        clientId,
        algorithm,
        deletedKeys: deletedKeys.length,
        keys: deletedKeys
      });
    } catch (error) {
      console.error('Rate limit reset error:', error);
      res.status(500).json({ error: 'Failed to reset rate limit', details: error.message });
    }
  });

  // GET /api/rate-limit/stats - Get rate limiting statistics
  router.get('/stats', async (req, res) => {
    try {
      // Get all rate limit keys
      const fixedKeys = await redisClient.keys('rate_limit:fixed:*');
      const slidingKeys = await redisClient.keys('rate_limit:sliding:*');
      const bucketKeys = await redisClient.keys('rate_limit:bucket:*');
      
      // Get Redis memory info
      const info = await redisClient.info('memory');
      const memoryInfo = info.split('\n').reduce((acc, line) => {
        if (line.includes(':')) {
          const [key, value] = line.split(':');
          acc[key.trim()] = value.trim();
        }
        return acc;
      }, {});
      
      res.json({
        message: 'Rate Limiting Statistics',
        stats: {
          totalRateLimitKeys: fixedKeys.length + slidingKeys.length + bucketKeys.length,
          fixedWindowKeys: fixedKeys.length,
          slidingWindowKeys: slidingKeys.length,
          tokenBucketKeys: bucketKeys.length,
          memoryUsage: {
            usedMemory: memoryInfo.used_memory_human,
            usedMemoryPeak: memoryInfo.used_memory_peak_human
          }
        }
      });
    } catch (error) {
      console.error('Rate limit stats error:', error);
      res.status(500).json({ error: 'Failed to get rate limit statistics', details: error.message });
    }
  });

  // Middleware for automatic rate limiting
  const createRateLimitMiddleware = (algorithm, limit, windowSize) => {
    return async (req, res, next) => {
      try {
        const clientId = req.ip || 'unknown';
        let result;
        
        switch (algorithm) {
          case 'fixed':
            result = await fixedWindowRateLimit(clientId, limit, windowSize);
            break;
          case 'sliding':
            result = await slidingWindowRateLimit(clientId, limit, windowSize);
            break;
          case 'bucket':
            result = await tokenBucketRateLimit(clientId, limit, 1, 1000);
            break;
          default:
            return next();
        }
        
        res.set({
          'X-RateLimit-Limit': limit.toString(),
          'X-RateLimit-Remaining': result.remaining.toString(),
          'X-RateLimit-Reset': new Date(result.resetTime).toISOString()
        });
        
        if (!result.allowed) {
          return res.status(429).json({
            error: 'Rate limit exceeded',
            retryAfter: Math.ceil((result.resetTime - Date.now()) / 1000)
          });
        }
        
        next();
      } catch (error) {
        console.error('Rate limit middleware error:', error);
        next();
      }
    };
  };

  // Apply rate limiting to this route
  router.use(createRateLimitMiddleware('sliding', 20, 60)); // 20 requests per minute

  return router;
};
