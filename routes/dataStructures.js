const express = require('express');

module.exports = (redisClient) => {
  const router = express.Router();

  // GET /api/data-structures - Demonstrate Redis data structures
  router.get('/', async (req, res) => {
    try {
      const demos = {};

      // 1. LISTS - Ordered collections of strings
      // Clear any existing list data
      await redisClient.del('demo:list:tasks');
      
      // Push items to list (left and right)
      await redisClient.lPush('demo:list:tasks', 'Complete Redis tutorial');
      await redisClient.rPush('demo:list:tasks', 'Build awesome app');
      await redisClient.lPush('demo:list:tasks', 'Learn Node.js');
      await redisClient.rPush('demo:list:tasks', 'Deploy to production');
      
      // Get list length and range
      const listLength = await redisClient.lLen('demo:list:tasks');
      const allTasks = await redisClient.lRange('demo:list:tasks', 0, -1);
      const firstThreeTasks = await redisClient.lRange('demo:list:tasks', 0, 2);
      
      // Pop items
      const poppedFromLeft = await redisClient.lPop('demo:list:tasks');
      const poppedFromRight = await redisClient.rPop('demo:list:tasks');
      
      demos.lists = {
        description: 'Lists are ordered collections. Great for queues, stacks, and timelines.',
        operations: {
          lPush: 'Add to left (beginning)',
          rPush: 'Add to right (end)',
          lPop: 'Remove from left',
          rPop: 'Remove from right',
          lRange: 'Get range of items',
          lLen: 'Get length'
        },
        example: {
          initial_tasks: allTasks,
          length: listLength,
          first_three: firstThreeTasks,
          popped_left: poppedFromLeft,
          popped_right: poppedFromRight,
          remaining_tasks: await redisClient.lRange('demo:list:tasks', 0, -1)
        }
      };

      // 2. SETS - Unordered collections of unique strings
      await redisClient.del('demo:set:tags');
      
      // Add items to set
      await redisClient.sAdd('demo:set:tags', 'javascript', 'redis', 'nodejs', 'webdev');
      await redisClient.sAdd('demo:set:tags', 'javascript'); // Duplicate - won't be added
      await redisClient.sAdd('demo:set:tags', 'database', 'caching');
      
      // Get all members
      const allTags = await redisClient.sMembers('demo:set:tags');
      const tagCount = await redisClient.sCard('demo:set:tags');
      
      // Check membership
      const hasRedis = await redisClient.sIsMember('demo:set:tags', 'redis');
      const hasPython = await redisClient.sIsMember('demo:set:tags', 'python');
      
      // Set operations
      await redisClient.sAdd('demo:set:backend', 'nodejs', 'redis', 'database', 'api');
      const intersection = await redisClient.sInter('demo:set:tags', 'demo:set:backend');
      const union = await redisClient.sUnion('demo:set:tags', 'demo:set:backend');
      const difference = await redisClient.sDiff('demo:set:tags', 'demo:set:backend');
      
      demos.sets = {
        description: 'Sets store unique values. Perfect for tags, categories, and set operations.',
        operations: {
          sAdd: 'Add members to set',
          sMembers: 'Get all members',
          sCard: 'Get member count',
          sIsMember: 'Check membership',
          sInter: 'Intersection of sets',
          sUnion: 'Union of sets',
          sDiff: 'Difference of sets'
        },
        example: {
          all_tags: allTags,
          count: tagCount,
          has_redis: hasRedis,
          has_python: hasPython,
          backend_tags: await redisClient.sMembers('demo:set:backend'),
          intersection: intersection,
          union: union,
          difference: difference
        }
      };

      // 3. HASHES - Field-value pairs (like objects)
      await redisClient.del('demo:hash:user:123');
      
      // Set hash fields
      await redisClient.hSet('demo:hash:user:123', {
        name: 'Alice Johnson',
        email: 'alice@example.com',
        age: '28',
        city: 'San Francisco',
        lastLogin: new Date().toISOString()
      });
      
      // Get specific fields
      const userName = await redisClient.hGet('demo:hash:user:123', 'name');
      const userEmail = await redisClient.hGet('demo:hash:user:123', 'email');
      
      // Get all fields
      const allFields = await redisClient.hGetAll('demo:hash:user:123');
      
      // Check if field exists
      const hasAge = await redisClient.hExists('demo:hash:user:123', 'age');
      const hasPhone = await redisClient.hExists('demo:hash:user:123', 'phone');
      
      // Increment numeric field
      await redisClient.hIncrBy('demo:hash:user:123', 'age', 1);
      const newAge = await redisClient.hGet('demo:hash:user:123', 'age');
      
      demos.hashes = {
        description: 'Hashes store field-value pairs. Ideal for objects and structured data.',
        operations: {
          hSet: 'Set hash fields',
          hGet: 'Get specific field',
          hGetAll: 'Get all fields',
          hExists: 'Check if field exists',
          hIncrBy: 'Increment numeric field',
          hDel: 'Delete fields'
        },
        example: {
          specific_fields: {
            name: userName,
            email: userEmail
          },
          all_fields: allFields,
          field_exists: {
            age: hasAge,
            phone: hasPhone
          },
          age_after_increment: newAge
        }
      };

      // 4. SORTED SETS - Sets with scores for ordering
      await redisClient.del('demo:zset:leaderboard');
      
      // Add members with scores
      await redisClient.zAdd('demo:zset:leaderboard', [
        { score: 1500, value: 'player1' },
        { score: 2300, value: 'player2' },
        { score: 1800, value: 'player3' },
        { score: 2100, value: 'player4' },
        { score: 1950, value: 'player5' }
      ]);
      
      // Get range (ascending order)
      const topPlayers = await redisClient.zRange('demo:zset:leaderboard', 0, 2);
      const topPlayersWithScores = await redisClient.zRange('demo:zset:leaderboard', 0, 2, { WITHSCORES: true });
      
      // Get range (descending order)
      const topPlayersDesc = await redisClient.zRange('demo:zset:leaderboard', 0, 2, { REV: true });
      const topPlayersDescWithScores = await redisClient.zRange('demo:zset:leaderboard', 0, 2, { REV: true, WITHSCORES: true });
      
      // Get count
      const playerCount = await redisClient.zCard('demo:zset:leaderboard');
      
      // Get score of specific member
      const player2Score = await redisClient.zScore('demo:zset:leaderboard', 'player2');
      
      // Get rank
      const player2Rank = await redisClient.zRank('demo:zset:leaderboard', 'player2');
      const player2RevRank = await redisClient.zRank('demo:zset:leaderboard', 'player2', { REV: true });
      
      demos.sortedSets = {
        description: 'Sorted sets maintain members with scores for automatic ordering. Perfect for leaderboards, rankings, and priority queues.',
        operations: {
          zAdd: 'Add members with scores',
          zRange: 'Get range (ascending)',
          zRangeRev: 'Get range (descending)',
          zRangeWithScores: 'Get range with scores',
          zCard: 'Get member count',
          zScore: 'Get member score',
          zRank: 'Get member rank',
          zRankRev: 'Get reverse rank'
        },
        example: {
          top_3_ascending: topPlayers,
          top_3_with_scores: topPlayersWithScores,
          top_3_descending: topPlayersDesc,
          top_3_desc_with_scores: topPlayersDescWithScores,
          total_players: playerCount,
          player2_score: player2Score,
          player2_rank: player2Rank + 1, // Convert to 1-based ranking
          player2_reverse_rank: player2RevRank + 1
        }
      };

      res.json({
        message: 'Redis Data Structures Demo',
        explanation: {
          lists: 'Use for queues, stacks, timelines, and ordered data',
          sets: 'Use for unique collections, tags, and set operations',
          hashes: 'Use for objects, user profiles, and structured data',
          sortedSets: 'Use for leaderboards, rankings, and priority queues'
        },
        demos
      });

    } catch (error) {
      console.error('Data structures error:', error);
      res.status(500).json({ error: 'Failed to demonstrate data structures', details: error.message });
    }
  });

  // POST /api/data-structures/list - Add item to list
  router.post('/list', async (req, res) => {
    try {
      const { key, value, position = 'right' } = req.body;
      
      if (!key || !value) {
        return res.status(400).json({ error: 'Key and value are required' });
      }

      let result;
      if (position === 'left') {
        result = await redisClient.lPush(key, value);
      } else {
        result = await redisClient.rPush(key, value);
      }

      const listItems = await redisClient.lRange(key, 0, -1);

      res.json({
        message: `Item added to ${position} of list`,
        key,
        value,
        position,
        newLength: result,
        listItems
      });
    } catch (error) {
      console.error('List operation error:', error);
      res.status(500).json({ error: 'Failed to add to list', details: error.message });
    }
  });

  // POST /api/data-structures/set - Add item to set
  router.post('/set', async (req, res) => {
    try {
      const { key, value } = req.body;
      
      if (!key || !value) {
        return res.status(400).json({ error: 'Key and value are required' });
      }

      const result = await redisClient.sAdd(key, value);
      const setMembers = await redisClient.sMembers(key);

      res.json({
        message: result === 1 ? 'Item added to set' : 'Item already exists in set',
        key,
        value,
        added: result === 1,
        setMembers
      });
    } catch (error) {
      console.error('Set operation error:', error);
      res.status(500).json({ error: 'Failed to add to set', details: error.message });
    }
  });

  // POST /api/data-structures/hash - Set hash field
  router.post('/hash', async (req, res) => {
    try {
      const { key, field, value } = req.body;
      
      if (!key || !field || value === undefined) {
        return res.status(400).json({ error: 'Key, field, and value are required' });
      }

      const result = await redisClient.hSet(key, field, value);
      const hashData = await redisClient.hGetAll(key);

      res.json({
        message: 'Hash field set successfully',
        key,
        field,
        value,
        isNewField: result === 1,
        hashData
      });
    } catch (error) {
      console.error('Hash operation error:', error);
      res.status(500).json({ error: 'Failed to set hash field', details: error.message });
    }
  });

  // POST /api/data-structures/sorted-set - Add item to sorted set
  router.post('/sorted-set', async (req, res) => {
    try {
      const { key, score, value } = req.body;
      
      if (!key || score === undefined || !value) {
        return res.status(400).json({ error: 'Key, score, and value are required' });
      }

      const result = await redisClient.zAdd(key, { score: parseFloat(score), value });
      const sortedSetData = await redisClient.zRangeWithScores(key, 0, -1);

      res.json({
        message: 'Item added to sorted set',
        key,
        score,
        value,
        added: result === 1,
        sortedSetData
      });
    } catch (error) {
      console.error('Sorted set operation error:', error);
      res.status(500).json({ error: 'Failed to add to sorted set', details: error.message });
    }
  });

  return router;
};
