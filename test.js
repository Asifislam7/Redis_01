const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testRedisFeatures() {
  console.log('🚀 Testing Redis Learning Project Features\n');
  
  try {
    // Test 1: Health Check
    console.log('1. Testing Health Check...');
    const health = await axios.get(`${BASE_URL}/health`);
    console.log('✅ Health Check:', health.data);
    console.log('');
    
    // Test 2: Basic Redis Operations
    console.log('2. Testing Basic Redis Operations...');
    const basic = await axios.get(`${BASE_URL}/api/basic`);
    console.log('✅ Basic Operations:', basic.data.message);
    console.log('   - SET/GET operations:', basic.data.operations.set ? 'Working' : 'Failed');
    console.log('   - Counter operations:', basic.data.operations.counter ? 'Working' : 'Failed');
    console.log('');
    
    // Test 3: Data Structures
    console.log('3. Testing Redis Data Structures...');
    const dataStructures = await axios.get(`${BASE_URL}/api/data-structures`);
    console.log('✅ Data Structures:', dataStructures.data.message);
    console.log('   - Lists:', dataStructures.data.demos.lists ? 'Working' : 'Failed');
    console.log('   - Sets:', dataStructures.data.demos.sets ? 'Working' : 'Failed');
    console.log('   - Hashes:', dataStructures.data.demos.hashes ? 'Working' : 'Failed');
    console.log('   - Sorted Sets:', dataStructures.data.demos.sortedSets ? 'Working' : 'Failed');
    console.log('');
    
    // Test 4: Caching
    console.log('4. Testing Caching...');
    const cache = await axios.get(`${BASE_URL}/api/cache/1`);
    console.log('✅ Caching:', cache.data.message);
    console.log('   - Source:', cache.data.source);
    console.log('   - Response Time:', cache.data.responseTime);
    console.log('');
    
    // Test 5: Session Management
    console.log('5. Testing Session Management...');
    const login = await axios.post(`${BASE_URL}/api/session/login`, {
      email: 'alice@example.com',
      password: 'password123'
    });
    console.log('✅ Session Login:', login.data.message);
    console.log('   - User:', login.data.user.name);
    console.log('   - Session ID:', login.data.sessionId);
    console.log('');
    
    // Test 6: Pub/Sub
    console.log('6. Testing Pub/Sub...');
    const pubsub = await axios.get(`${BASE_URL}/api/message/demo`);
    console.log('✅ Pub/Sub:', pubsub.data.message);
    console.log('   - Channels:', pubsub.data.demoResults.length);
    console.log('');
    
    // Test 7: Rate Limiting
    console.log('7. Testing Rate Limiting...');
    const rateLimit = await axios.get(`${BASE_URL}/api/rate-limit/demo`);
    console.log('✅ Rate Limiting:', rateLimit.data.message);
    console.log('   - Fixed Window:', rateLimit.data.results.fixedWindow.length, 'tests');
    console.log('   - Sliding Window:', rateLimit.data.results.slidingWindow.length, 'tests');
    console.log('   - Token Bucket:', rateLimit.data.results.tokenBucket.length, 'tests');
    console.log('');
    
    // Test 8: Redis Streams
    console.log('8. Testing Redis Streams...');
    const streams = await axios.get(`${BASE_URL}/api/streams/demo`);
    console.log('✅ Redis Streams:', streams.data.message);
    console.log('   - Events Added:', streams.data.demo.addedEvents);
    console.log('   - Messages Read:', streams.data.demo.readMessages);
    console.log('');
    
    console.log('🎉 All tests completed successfully!');
    console.log('\n📚 Redis Concepts Covered:');
    console.log('   ✓ Basic Operations (SET, GET, DEL, EXISTS, TTL)');
    console.log('   ✓ Data Structures (Lists, Sets, Hashes, Sorted Sets)');
    console.log('   ✓ Caching for Performance');
    console.log('   ✓ Session Management');
    console.log('   ✓ Publish/Subscribe Messaging');
    console.log('   ✓ Rate Limiting Algorithms');
    console.log('   ✓ Redis Streams for Real-time Data');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('   Response:', error.response.data);
    }
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  testRedisFeatures();
}

module.exports = testRedisFeatures;
