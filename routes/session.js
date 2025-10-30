const express = require('express');
const { v4: uuidv4 } = require('uuid');

module.exports = (redisClient) => {
  const router = express.Router();

  // Simulate user database
  const users = {
    'alice@example.com': { id: 1, name: 'Alice Johnson', password: 'password123', role: 'admin' },
    'bob@example.com': { id: 2, name: 'Bob Smith', password: 'password456', role: 'user' },
    'charlie@example.com': { id: 3, name: 'Charlie Brown', password: 'password789', role: 'user' }
  };

  // POST /api/session/login - Login and create session
  router.post('/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }

      // Simulate user authentication
      const user = users[email];
      if (!user || user.password !== password) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Create session
      const sessionId = uuidv4();
      const sessionData = {
        userId: user.id,
        email: email,
        name: user.name,
        role: user.role,
        loginTime: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
        ipAddress: req.ip || 'unknown'
      };

      // Store session in Redis with 24 hour expiration
      await redisClient.setEx(`session:${sessionId}`, 86400, JSON.stringify(sessionData));
      
      // Store user sessions mapping
      await redisClient.sAdd(`user:sessions:${user.id}`, sessionId);
      
      // Set session cookie
      req.session.sessionId = sessionId;
      req.session.userId = user.id;

      res.json({
        message: 'Login successful',
        sessionId,
        user: {
          id: user.id,
          name: user.name,
          email: email,
          role: user.role
        },
        sessionInfo: {
          expiresIn: '24 hours',
          loginTime: sessionData.loginTime
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Login failed', details: error.message });
    }
  });

  // GET /api/session/me - Get current session info
  router.get('/me', async (req, res) => {
    try {
      const sessionId = req.session.sessionId;
      
      if (!sessionId) {
        return res.status(401).json({ error: 'No active session' });
      }

      const sessionData = await redisClient.get(`session:${sessionId}`);
      
      if (!sessionData) {
        // Session expired or doesn't exist
        req.session.destroy();
        return res.status(401).json({ error: 'Session expired' });
      }

      const session = JSON.parse(sessionData);
      
      // Update last activity
      session.lastActivity = new Date().toISOString();
      await redisClient.setEx(`session:${sessionId}`, 86400, JSON.stringify(session));

      res.json({
        message: 'Session info retrieved',
        session: {
          id: sessionId,
          userId: session.userId,
          email: session.email,
          name: session.name,
          role: session.role,
          loginTime: session.loginTime,
          lastActivity: session.lastActivity,
          ipAddress: session.ipAddress
        }
      });
    } catch (error) {
      console.error('Session info error:', error);
      res.status(500).json({ error: 'Failed to get session info', details: error.message });
    }
  });

  // POST /api/session/logout - Logout and destroy session
  router.post('/logout', async (req, res) => {
    try {
      const sessionId = req.session.sessionId;
      
      if (sessionId) {
        // Get session data to find userId
        const sessionData = await redisClient.get(`session:${sessionId}`);
        
        if (sessionData) {
          const session = JSON.parse(sessionData);
          
          // Remove session from user's sessions
          await redisClient.sRem(`user:sessions:${session.userId}`, sessionId);
          
          // Delete session
          await redisClient.del(`session:${sessionId}`);
        }
      }
      
      // Destroy express session
      req.session.destroy();
      
      res.json({
        message: 'Logout successful',
        sessionDestroyed: true
      });
    } catch (error) {
      console.error('Logout error:', error);
      res.status(500).json({ error: 'Logout failed', details: error.message });
    }
  });

  // GET /api/session/sessions - Get all sessions for current user
  router.get('/sessions', async (req, res) => {
    try {
      const sessionId = req.session.sessionId;
      
      if (!sessionId) {
        return res.status(401).json({ error: 'No active session' });
      }

      const sessionData = await redisClient.get(`session:${sessionId}`);
      
      if (!sessionData) {
        return res.status(401).json({ error: 'Session expired' });
      }

      const session = JSON.parse(sessionData);
      const userSessions = await redisClient.sMembers(`user:sessions:${session.userId}`);
      
      // Get details for each session
      const sessionDetails = [];
      for (const sessId of userSessions) {
        const sessData = await redisClient.get(`session:${sessId}`);
        if (sessData) {
          const sess = JSON.parse(sessData);
          sessionDetails.push({
            sessionId: sessId,
            loginTime: sess.loginTime,
            lastActivity: sess.lastActivity,
            ipAddress: sess.ipAddress,
            isCurrent: sessId === sessionId
          });
        }
      }

      res.json({
        message: 'User sessions retrieved',
        userId: session.userId,
        totalSessions: sessionDetails.length,
        sessions: sessionDetails
      });
    } catch (error) {
      console.error('Sessions list error:', error);
      res.status(500).json({ error: 'Failed to get sessions', details: error.message });
    }
  });

  // DELETE /api/session/sessions/:sessionId - Terminate specific session
  router.delete('/sessions/:sessionId', async (req, res) => {
    try {
      const { sessionId } = req.params;
      const currentSessionId = req.session.sessionId;
      
      if (!currentSessionId) {
        return res.status(401).json({ error: 'No active session' });
      }

      // Get current session to verify user
      const currentSessionData = await redisClient.get(`session:${currentSessionId}`);
      
      if (!currentSessionData) {
        return res.status(401).json({ error: 'Current session expired' });
      }

      const currentSession = JSON.parse(currentSessionData);
      
      // Get target session
      const targetSessionData = await redisClient.get(`session:${sessionId}`);
      
      if (!targetSessionData) {
        return res.status(404).json({ error: 'Session not found' });
      }

      const targetSession = JSON.parse(targetSessionData);
      
      // Verify user owns this session
      if (targetSession.userId !== currentSession.userId) {
        return res.status(403).json({ error: 'Cannot terminate another user\'s session' });
      }

      // Remove session from user's sessions
      await redisClient.sRem(`user:sessions:${targetSession.userId}`, sessionId);
      
      // Delete session
      await redisClient.del(`session:${sessionId}`);
      
      // If terminating current session, destroy express session
      if (sessionId === currentSessionId) {
        req.session.destroy();
      }

      res.json({
        message: 'Session terminated successfully',
        terminatedSessionId: sessionId,
        wasCurrentSession: sessionId === currentSessionId
      });
    } catch (error) {
      console.error('Session termination error:', error);
      res.status(500).json({ error: 'Failed to terminate session', details: error.message });
    }
  });

  // GET /api/session/stats - Get session statistics
  router.get('/stats', async (req, res) => {
    try {
      // Get all session keys
      const sessionKeys = await redisClient.keys('session:*');
      
      // Get all user session keys
      const userSessionKeys = await redisClient.keys('user:sessions:*');
      
      // Count active sessions
      let activeSessions = 0;
      let expiredSessions = 0;
      
      for (const key of sessionKeys) {
        const ttl = await redisClient.ttl(key);
        if (ttl > 0) {
          activeSessions++;
        } else {
          expiredSessions++;
        }
      }
      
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
        message: 'Session Statistics',
        stats: {
          totalSessionKeys: sessionKeys.length,
          totalUserSessionMappings: userSessionKeys.length,
          activeSessions,
          expiredSessions,
          memoryUsage: {
            usedMemory: memoryInfo.used_memory_human,
            usedMemoryPeak: memoryInfo.used_memory_peak_human
          }
        }
      });
    } catch (error) {
      console.error('Session stats error:', error);
      res.status(500).json({ error: 'Failed to get session statistics', details: error.message });
    }
  });

  // POST /api/session/refresh - Refresh session TTL
  router.post('/refresh', async (req, res) => {
    try {
      const sessionId = req.session.sessionId;
      
      if (!sessionId) {
        return res.status(401).json({ error: 'No active session' });
      }

      const sessionData = await redisClient.get(`session:${sessionId}`);
      
      if (!sessionData) {
        req.session.destroy();
        return res.status(401).json({ error: 'Session expired' });
      }

      const session = JSON.parse(sessionData);
      
      // Update last activity
      session.lastActivity = new Date().toISOString();
      
      // Refresh TTL
      await redisClient.setEx(`session:${sessionId}`, 86400, JSON.stringify(session));

      res.json({
        message: 'Session refreshed successfully',
        newExpiry: '24 hours from now',
        lastActivity: session.lastActivity
      });
    } catch (error) {
      console.error('Session refresh error:', error);
      res.status(500).json({ error: 'Failed to refresh session', details: error.message });
    }
  });

  return router;
};
