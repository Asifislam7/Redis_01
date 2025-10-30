const express = require('express');

module.exports = (redisClient) => {
  const router = express.Router();

  // Store active subscribers for demo purposes
  const activeSubscribers = new Map();

  // POST /api/message/publish - Publish a message to a channel
  router.post('/publish', async (req, res) => {
    try {
      const { channel, message, type = 'text' } = req.body;
      
      if (!channel || !message) {
        return res.status(400).json({ error: 'Channel and message are required' });
      }

      const messageData = {
        id: Date.now() + Math.random(),
        channel,
        message,
        type,
        timestamp: new Date().toISOString(),
        publisher: 'demo-user'
      };

      // Publish message to Redis channel
      const subscribersCount = await redisClient.publish(channel, JSON.stringify(messageData));
      
      res.json({
        message: 'Message published successfully',
        channel,
        subscribersCount,
        messageData
      });
    } catch (error) {
      console.error('Publish error:', error);
      res.status(500).json({ error: 'Failed to publish message', details: error.message });
    }
  });

  // POST /api/message/subscribe - Subscribe to a channel
  router.post('/subscribe', async (req, res) => {
    try {
      const { channel, subscriberId } = req.body;
      
      if (!channel) {
        return res.status(400).json({ error: 'Channel is required' });
      }

      const subId = subscriberId || `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Create a new Redis client for subscription (Redis clients can't be used for both pub and sub)
      const subscriberClient = redisClient.duplicate();
      await subscriberClient.connect();
      
      // Subscribe to channel
      await subscriberClient.subscribe(channel, (message) => {
        try {
          const messageData = JSON.parse(message);
          console.log(`Subscriber ${subId} received message on ${channel}:`, messageData);
          
          // Store message for demo purposes
          if (!activeSubscribers.has(subId)) {
            activeSubscribers.set(subId, []);
          }
          activeSubscribers.get(subId).push(messageData);
        } catch (error) {
          console.error('Error parsing message:', error);
        }
      });
      
      // Store subscriber info
      activeSubscribers.set(subId, []);
      
      res.json({
        message: 'Subscribed to channel successfully',
        channel,
        subscriberId: subId,
        status: 'listening'
      });
    } catch (error) {
      console.error('Subscribe error:', error);
      res.status(500).json({ error: 'Failed to subscribe to channel', details: error.message });
    }
  });

  // GET /api/message/channels - Get list of active channels
  router.get('/channels', async (req, res) => {
    try {
      // Get all channel patterns
      const channelPatterns = await redisClient.pubSubChannels('*');
      
      res.json({
        message: 'Active channels retrieved',
        channels: channelPatterns,
        totalChannels: channelPatterns.length
      });
    } catch (error) {
      console.error('Channels error:', error);
      res.status(500).json({ error: 'Failed to get channels', details: error.message });
    }
  });

  // GET /api/message/subscribers/:subscriberId - Get messages for a subscriber
  router.get('/subscribers/:subscriberId', async (req, res) => {
    try {
      const { subscriberId } = req.params;
      
      const messages = activeSubscribers.get(subscriberId) || [];
      
      res.json({
        message: 'Subscriber messages retrieved',
        subscriberId,
        messageCount: messages.length,
        messages: messages.slice(-10) // Return last 10 messages
      });
    } catch (error) {
      console.error('Subscriber messages error:', error);
      res.status(500).json({ error: 'Failed to get subscriber messages', details: error.message });
    }
  });

  // POST /api/message/broadcast - Broadcast message to multiple channels
  router.post('/broadcast', async (req, res) => {
    try {
      const { channels, message, type = 'broadcast' } = req.body;
      
      if (!channels || !Array.isArray(channels) || !message) {
        return res.status(400).json({ error: 'Channels array and message are required' });
      }

      const results = [];
      
      for (const channel of channels) {
        const messageData = {
          id: Date.now() + Math.random(),
          channel,
          message,
          type,
          timestamp: new Date().toISOString(),
          publisher: 'broadcast-system'
        };

        const subscribersCount = await redisClient.publish(channel, JSON.stringify(messageData));
        results.push({
          channel,
          subscribersCount,
          messageData
        });
      }
      
      res.json({
        message: 'Broadcast completed',
        totalChannels: channels.length,
        results
      });
    } catch (error) {
      console.error('Broadcast error:', error);
      res.status(500).json({ error: 'Failed to broadcast message', details: error.message });
    }
  });

  // GET /api/message/demo - Demo pub/sub with sample data
  router.get('/demo', async (req, res) => {
    try {
      // Create demo channels and messages
      const demoChannels = ['notifications', 'updates', 'alerts'];
      const demoMessages = [
        { channel: 'notifications', message: 'New user registered', type: 'info' },
        { channel: 'updates', message: 'System maintenance scheduled', type: 'warning' },
        { channel: 'alerts', message: 'High CPU usage detected', type: 'error' }
      ];

      const results = [];
      
      for (const msg of demoMessages) {
        const messageData = {
          id: Date.now() + Math.random(),
          channel: msg.channel,
          message: msg.message,
          type: msg.type,
          timestamp: new Date().toISOString(),
          publisher: 'demo-system'
        };

        const subscribersCount = await redisClient.publish(msg.channel, JSON.stringify(messageData));
        results.push({
          channel: msg.channel,
          subscribersCount,
          message: msg.message,
          type: msg.type
        });
      }
      
      res.json({
        message: 'Pub/Sub Demo Completed',
        explanation: {
          concept: 'Publish/Subscribe is a messaging pattern where publishers send messages to channels without knowing who will receive them',
          benefits: [
            'Decoupled communication',
            'Real-time messaging',
            'Scalable architecture',
            'Event-driven systems'
          ],
          useCases: [
            'Real-time notifications',
            'Live chat systems',
            'Event broadcasting',
            'System monitoring alerts'
          ]
        },
        demoResults: results,
        availableChannels: demoChannels
      });
    } catch (error) {
      console.error('Demo error:', error);
      res.status(500).json({ error: 'Failed to run demo', details: error.message });
    }
  });

  // DELETE /api/message/unsubscribe/:subscriberId - Unsubscribe from all channels
  router.delete('/unsubscribe/:subscriberId', async (req, res) => {
    try {
      const { subscriberId } = req.params;
      
      // Remove subscriber from our tracking
      const removed = activeSubscribers.delete(subscriberId);
      
      res.json({
        message: removed ? 'Subscriber removed successfully' : 'Subscriber not found',
        subscriberId,
        removed
      });
    } catch (error) {
      console.error('Unsubscribe error:', error);
      res.status(500).json({ error: 'Failed to unsubscribe', details: error.message });
    }
  });

  // GET /api/message/stats - Get pub/sub statistics
  router.get('/stats', async (req, res) => {
    try {
      const activeChannels = await redisClient.pubSubChannels('*');
      const activeSubscribersCount = activeSubscribers.size;
      
      // Get Redis info
      const info = await redisClient.info('stats');
      const statsInfo = info.split('\n').reduce((acc, line) => {
        if (line.includes(':')) {
          const [key, value] = line.split(':');
          acc[key.trim()] = value.trim();
        }
        return acc;
      }, {});

      res.json({
        message: 'Pub/Sub Statistics',
        stats: {
          activeChannels: activeChannels.length,
          activeSubscribers: activeSubscribersCount,
          redisStats: {
            totalConnections: statsInfo.total_connections_received,
            commandsProcessed: statsInfo.total_commands_processed,
            keyspaceHits: statsInfo.keyspace_hits,
            keyspaceMisses: statsInfo.keyspace_misses
          }
        }
      });
    } catch (error) {
      console.error('Stats error:', error);
      res.status(500).json({ error: 'Failed to get statistics', details: error.message });
    }
  });

  return router;
};
