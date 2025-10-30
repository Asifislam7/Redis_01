const express = require('express');

module.exports = (redisClient) => {
  const router = express.Router();

  // GET /api/basic - Demonstrate basic Redis operations
  router.get('/', async (req, res) => {
    try {
      const operations = {};

      // 1. SET operation - Store a key-value pair
      await redisClient.set('demo:user:1', JSON.stringify({
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        createdAt: new Date().toISOString()
      }));
      
      // Set with expiration (TTL - Time To Live)
      await redisClient.setEx('demo:temp:data', 60, 'This data expires in 60 seconds');
      
      operations.set = {
        description: 'Stored user data and temporary data with expiration',
        keys: ['demo:user:1', 'demo:temp:data'],
        ttl: '60 seconds for temp data'
      };

      // 2. GET operation - Retrieve stored data
      const userData = await redisClient.get('demo:user:1');
      const tempData = await redisClient.get('demo:temp:data');
      
      operations.get = {
        description: 'Retrieved stored data',
        userData: JSON.parse(userData),
        tempData: tempData
      };

      // 3. EXISTS operation - Check if key exists
      const userExists = await redisClient.exists('demo:user:1');
      const nonExistentExists = await redisClient.exists('demo:non-existent');
      
      operations.exists = {
        description: 'Check if keys exist',
        'demo:user:1': userExists === 1,
        'demo:non-existent': nonExistentExists === 1
      };

      // 4. TTL operation - Check time to live
      const userTTL = await redisClient.ttl('demo:user:1');
      const tempTTL = await redisClient.ttl('demo:temp:data');
      
      operations.ttl = {
        description: 'Time to live for keys',
        'demo:user:1': userTTL === -1 ? 'No expiration' : `${userTTL} seconds`,
        'demo:temp:data': `${tempTTL} seconds`
      };

      // 5. KEYS operation - List keys with pattern
      const allKeys = await redisClient.keys('demo:*');
      
      operations.keys = {
        description: 'List all keys matching pattern "demo:*"',
        keys: allKeys
      };

      // 6. INCR operation - Increment a counter
      await redisClient.set('demo:counter', '0');
      const counter1 = await redisClient.incr('demo:counter');
      const counter2 = await redisClient.incr('demo:counter');
      const counter3 = await redisClient.incrBy('demo:counter', 5);
      
      operations.counter = {
        description: 'Counter operations',
        initial: 0,
        after_incr: counter1,
        after_second_incr: counter2,
        after_incrBy_5: counter3
      };

      // 7. MSET/MGET operations - Multiple operations
      await redisClient.mSet({
        'demo:multi:1': 'value1',
        'demo:multi:2': 'value2',
        'demo:multi:3': 'value3'
      });
      
      const multiValues = await redisClient.mGet(['demo:multi:1', 'demo:multi:2', 'demo:multi:3']);
      
      operations.multi = {
        description: 'Multiple SET and GET operations',
        set_keys: ['demo:multi:1', 'demo:multi:2', 'demo:multi:3'],
        values: multiValues
      };

      res.json({
        message: 'Basic Redis Operations Demo',
        explanation: {
          set: 'Stores key-value pairs. Can set expiration with SETEX.',
          get: 'Retrieves value by key. Returns null if key doesn\'t exist.',
          exists: 'Checks if key exists. Returns 1 if exists, 0 if not.',
          ttl: 'Returns time to live in seconds. -1 means no expiration, -2 means key doesn\'t exist.',
          keys: 'Lists keys matching a pattern. Use carefully in production!',
          incr: 'Increments a numeric value. Great for counters and IDs.',
          mset_mget: 'Batch operations for better performance.'
        },
        operations
      });

    } catch (error) {
      console.error('Basic operations error:', error);
      res.status(500).json({ error: 'Failed to perform basic operations', details: error.message });
    }
  });

  // DELETE /api/basic/:key - Delete a specific key
  router.delete('/:key', async (req, res) => {
    try {
      const { key } = req.params;
      const result = await redisClient.del(key);
      
      res.json({
        message: `Key '${key}' ${result === 1 ? 'deleted successfully' : 'not found'}`,
        deleted: result === 1
      });
    } catch (error) {
      console.error('Delete operation error:', error);
      res.status(500).json({ error: 'Failed to delete key', details: error.message });
    }
  });

  // POST /api/basic/set - Set a custom key-value pair
  router.post('/set', async (req, res) => {
    try {
      const { key, value, ttl } = req.body;
      
      if (!key || value === undefined) {
        return res.status(400).json({ error: 'Key and value are required' });
      }

      let result;
      if (ttl) {
        result = await redisClient.setEx(key, ttl, JSON.stringify(value));
      } else {
        result = await redisClient.set(key, JSON.stringify(value));
      }

      res.json({
        message: 'Key set successfully',
        key,
        value,
        ttl: ttl ? `${ttl} seconds` : 'No expiration',
        result
      });
    } catch (error) {
      console.error('Set operation error:', error);
      res.status(500).json({ error: 'Failed to set key', details: error.message });
    }
  });

  // GET /api/basic/get/:key - Get a specific key
  router.get('/get/:key', async (req, res) => {
    try {
      const { key } = req.params;
      const value = await redisClient.get(key);
      
      if (value === null) {
        return res.status(404).json({ error: 'Key not found' });
      }

      // Try to parse as JSON, fallback to string
      let parsedValue;
      try {
        parsedValue = JSON.parse(value);
      } catch {
        parsedValue = value;
      }

      res.json({
        key,
        value: parsedValue,
        rawValue: value
      });
    } catch (error) {
      console.error('Get operation error:', error);
      res.status(500).json({ error: 'Failed to get key', details: error.message });
    }
  });

  return router;
};
