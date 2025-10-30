const express = require('express');

module.exports = (redisClient) => {
  const router = express.Router();

  // POST /api/streams/add - Add event to stream
  router.post('/add', async (req, res) => {
    try {
      const { stream, event, data } = req.body;
      
      if (!stream || !event) {
        return res.status(400).json({ error: 'Stream and event are required' });
      }

      const streamData = {
        event,
        timestamp: new Date().toISOString(),
        data: data || {},
        source: 'api'
      };

      // Add to stream
      const messageId = await redisClient.xAdd(stream, '*', {
        event: event,
        timestamp: streamData.timestamp,
        data: JSON.stringify(streamData.data || {}),
        source: streamData.source
      });
      
      res.json({
        message: 'Event added to stream successfully',
        stream,
        messageId,
        event,
        data: streamData
      });
    } catch (error) {
      console.error('Stream add error:', error);
      res.status(500).json({ error: 'Failed to add event to stream', details: error.message });
    }
  });

  // GET /api/streams/read/:stream - Read events from stream
  router.get('/read/:stream', async (req, res) => {
    try {
      const { stream } = req.params;
      const { count = 10, start = '-' } = req.query;
      
      // Read from stream
      const messages = await redisClient.xRead(
        [{ key: stream, id: start }],
        { COUNT: parseInt(count), BLOCK: 0 }
      );
      
      if (!messages || messages.length === 0) {
        return res.json({
          message: 'No messages found in stream',
          stream,
          messages: []
        });
      }
      
      const streamMessages = messages[0].messages.map(msg => ({
        id: msg.id,
        fields: msg.message
      }));
      
      res.json({
        message: 'Stream messages retrieved',
        stream,
        count: streamMessages.length,
        messages: streamMessages
      });
    } catch (error) {
      console.error('Stream read error:', error);
      res.status(500).json({ error: 'Failed to read from stream', details: error.message });
    }
  });

  // GET /api/streams/range/:stream - Get range of messages from stream
  router.get('/range/:stream', async (req, res) => {
    try {
      const { stream } = req.params;
      const { start = '-', end = '+', count = 10 } = req.query;
      
      // Get range of messages
      const messages = await redisClient.xRange(stream, start, end, { COUNT: parseInt(count) });
      
      res.json({
        message: 'Stream range retrieved',
        stream,
        range: { start, end },
        count: messages.length,
        messages: messages.map(msg => ({
          id: msg.id,
          fields: msg.message
        }))
      });
    } catch (error) {
      console.error('Stream range error:', error);
      res.status(500).json({ error: 'Failed to get stream range', details: error.message });
    }
  });

  // POST /api/streams/group/create - Create consumer group
  router.post('/group/create', async (req, res) => {
    try {
      const { stream, group, startId = '0' } = req.body;
      
      if (!stream || !group) {
        return res.status(400).json({ error: 'Stream and group are required' });
      }

      // Create consumer group
      await redisClient.xGroupCreate(stream, group, startId, { MKSTREAM: true });
      
      res.json({
        message: 'Consumer group created successfully',
        stream,
        group,
        startId
      });
    } catch (error) {
      if (error.message.includes('BUSYGROUP')) {
        res.status(409).json({ error: 'Consumer group already exists' });
      } else {
        console.error('Group create error:', error);
        res.status(500).json({ error: 'Failed to create consumer group', details: error.message });
      }
    }
  });

  // POST /api/streams/group/read - Read from consumer group
  router.post('/group/read', async (req, res) => {
    try {
      const { stream, group, consumer, count = 1 } = req.body;
      
      if (!stream || !group || !consumer) {
        return res.status(400).json({ error: 'Stream, group, and consumer are required' });
      }

      // Read from consumer group
      const messages = await redisClient.xReadGroup(
        group,
        consumer,
        [{ key: stream, id: '>' }],
        { COUNT: parseInt(count), BLOCK: 1000 }
      );
      
      if (!messages || messages.length === 0) {
        return res.json({
          message: 'No messages available for consumer',
          stream,
          group,
          consumer,
          messages: []
        });
      }
      
      const streamMessages = messages[0].messages.map(msg => ({
        id: msg.id,
        fields: msg.message
      }));
      
      res.json({
        message: 'Messages read from consumer group',
        stream,
        group,
        consumer,
        count: streamMessages.length,
        messages: streamMessages
      });
    } catch (error) {
      console.error('Group read error:', error);
      res.status(500).json({ error: 'Failed to read from consumer group', details: error.message });
    }
  });

  // POST /api/streams/group/ack - Acknowledge message processing
  router.post('/group/ack', async (req, res) => {
    try {
      const { stream, group, messageIds } = req.body;
      
      if (!stream || !group || !messageIds || !Array.isArray(messageIds)) {
        return res.status(400).json({ error: 'Stream, group, and messageIds array are required' });
      }

      // Acknowledge messages
      const ackedCount = await redisClient.xAck(stream, group, ...messageIds);
      
      res.json({
        message: 'Messages acknowledged successfully',
        stream,
        group,
        messageIds,
        ackedCount
      });
    } catch (error) {
      console.error('Group ack error:', error);
      res.status(500).json({ error: 'Failed to acknowledge messages', details: error.message });
    }
  });

  // GET /api/streams/info/:stream - Get stream information
  router.get('/info/:stream', async (req, res) => {
    try {
      const { stream } = req.params;
      
      // Get stream info
      const info = await redisClient.xInfoStream(stream);
      
      res.json({
        message: 'Stream information retrieved',
        stream,
        info: {
          length: info.length,
          radixTreeKeys: info.radixTreeKeys,
          radixTreeNodes: info.radixTreeNodes,
          groups: info.groups,
          lastGeneratedId: info.lastGeneratedId,
          firstEntry: info.firstEntry,
          lastEntry: info.lastEntry
        }
      });
    } catch (error) {
      console.error('Stream info error:', error);
      res.status(500).json({ error: 'Failed to get stream information', details: error.message });
    }
  });

  // GET /api/streams/groups/:stream - Get consumer groups for stream
  router.get('/groups/:stream', async (req, res) => {
    try {
      const { stream } = req.params;
      
      // Get consumer groups
      const groups = await redisClient.xInfoGroups(stream);
      
      res.json({
        message: 'Consumer groups retrieved',
        stream,
        groups: groups.map(group => ({
          name: group.name,
          consumers: group.consumers,
          pending: group.pending,
          lastDeliveredId: group.lastDeliveredId
        }))
      });
    } catch (error) {
      console.error('Stream groups error:', error);
      res.status(500).json({ error: 'Failed to get consumer groups', details: error.message });
    }
  });

  // GET /api/streams/demo - Demo Redis Streams functionality
  router.get('/demo', async (req, res) => {
    try {
      const streamName = 'demo:events';
      const groupName = 'demo-group';
      const consumerName = 'demo-consumer';
      
      // Clear any existing demo data
      try {
        await redisClient.del(streamName);
      } catch (e) {
        // Stream might not exist, that's okay
      }
      
      // Create demo events
      const events = [
        { event: 'user_login', data: { userId: '123', ip: '192.168.1.1' } },
        { event: 'page_view', data: { page: '/home', userId: '123' } },
        { event: 'user_logout', data: { userId: '123', sessionDuration: '1800' } },
        { event: 'error_occurred', data: { error: 'Database connection failed', severity: 'high' } },
        { event: 'payment_processed', data: { amount: '99.99', currency: 'USD', userId: '456' } }
      ];
      
      const addedEvents = [];
      
      // Add events to stream
      for (const event of events) {
        const messageId = await redisClient.xAdd(streamName, '*', {
          event: event.event,
          timestamp: new Date().toISOString(),
          data: JSON.stringify(event.data || {}),
          source: 'demo-system'
        });
        addedEvents.push({ messageId, ...event });
      }
      
      // Create consumer group
      try {
        await redisClient.xGroupCreate(streamName, groupName, '0', { MKSTREAM: true });
      } catch (e) {
        // Group might already exist
      }
      
      // Read some messages from the group
      const messages = await redisClient.xReadGroup(
        groupName,
        consumerName,
        [{ key: streamName, id: '>' }],
        { COUNT: 3, BLOCK: 100 }
      );
      
      let readMessages = [];
      if (messages && messages.length > 0) {
        readMessages = messages[0].messages.map(msg => ({
          id: msg.id,
          fields: msg.message
        }));
      }
      
      res.json({
        message: 'Redis Streams Demo Completed',
        explanation: {
          concept: 'Redis Streams are append-only data structures that model a log. Perfect for event sourcing, audit logs, and real-time data processing.',
          benefits: [
            'Event sourcing and audit trails',
            'Real-time data processing',
            'Consumer groups for scalable processing',
            'Message persistence and replay',
            'Time-series data handling'
          ],
          useCases: [
            'Activity feeds and notifications',
            'Audit logs and compliance',
            'Real-time analytics',
            'Event-driven architectures',
            'Message queues with persistence'
          ]
        },
        demo: {
          streamName,
          groupName,
          consumerName,
          addedEvents: addedEvents.length,
          events: addedEvents,
          readMessages: readMessages.length,
          messages: readMessages
        }
      });
    } catch (error) {
      console.error('Streams demo error:', error);
      res.status(500).json({ error: 'Failed to run streams demo', details: error.message });
    }
  });

  // DELETE /api/streams/:stream - Delete stream
  router.delete('/:stream', async (req, res) => {
    try {
      const { stream } = req.params;
      
      const result = await redisClient.del(stream);
      
      res.json({
        message: result === 1 ? 'Stream deleted successfully' : 'Stream not found',
        stream,
        deleted: result === 1
      });
    } catch (error) {
      console.error('Stream delete error:', error);
      res.status(500).json({ error: 'Failed to delete stream', details: error.message });
    }
  });

  // GET /api/streams/stats - Get streams statistics
  router.get('/stats', async (req, res) => {
    try {
      // Get all stream keys
      const streamKeys = await redisClient.keys('*:events');
      const demoKeys = await redisClient.keys('demo:*');
      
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
        message: 'Streams Statistics',
        stats: {
          totalStreams: streamKeys.length + demoKeys.length,
          eventStreams: streamKeys.length,
          demoStreams: demoKeys.length,
          memoryUsage: {
            usedMemory: memoryInfo.used_memory_human,
            usedMemoryPeak: memoryInfo.used_memory_peak_human
          }
        }
      });
    } catch (error) {
      console.error('Streams stats error:', error);
      res.status(500).json({ error: 'Failed to get streams statistics', details: error.message });
    }
  });

  return router;
};
