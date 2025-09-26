const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function testEndpoints() {
  console.log('🧪 Testing AyurSutra API Endpoints\n');

  const tests = [
    {
      name: 'Health Check',
      method: 'GET',
      url: `${BASE_URL}/health`,
      expectStatus: 200
    },
    {
      name: 'API Root',
      method: 'GET',
      url: `${BASE_URL}`,
      expectStatus: 200
    },
    {
      name: 'Centers (Public)',
      method: 'GET',
      url: `${BASE_URL}/centers`,
      expectStatus: 200
    },
    {
      name: 'Auth Register (No Body)',
      method: 'POST',
      url: `${BASE_URL}/auth/register`,
      expectStatus: 400 // Should fail validation
    },
    {
      name: 'Auth Login (No Body)',
      method: 'POST',
      url: `${BASE_URL}/auth/login`,
      expectStatus: 400 // Should fail validation
    },
    {
      name: 'Users (Unauthorized)',
      method: 'GET',
      url: `${BASE_URL}/users`,
      expectStatus: 401 // Should require auth
    },
    {
      name: 'Appointments (Unauthorized)',
      method: 'GET',
      url: `${BASE_URL}/appointments`,
      expectStatus: 401 // Should require auth
    },
    {
      name: 'Notifications (Unauthorized)',
      method: 'GET',
      url: `${BASE_URL}/notifications`,
      expectStatus: 401 // Should require auth
    },
    {
      name: 'Feedback (Unauthorized)',
      method: 'GET',
      url: `${BASE_URL}/feedback`,
      expectStatus: 401 // Should require auth
    },
    {
      name: 'Admin Dashboard (Unauthorized)',
      method: 'GET',
      url: `${BASE_URL}/admin/dashboard/stats`,
      expectStatus: 401 // Should require auth
    }
  ];

  let passed = 0;
  let failed = 0;

  for (const test of tests) {
    try {
      const response = await axios({
        method: test.method,
        url: test.url,
        validateStatus: () => true // Don't throw on any status
      });

      const statusMatch = response.status === test.expectStatus;
      const result = statusMatch ? '✅ PASS' : '❌ FAIL';
      
      console.log(`${result} ${test.name}`);
      console.log(`   Expected: ${test.expectStatus}, Got: ${response.status}`);
      
      if (response.data && response.data.message) {
        console.log(`   Message: ${response.data.message}`);
      }
      
      if (statusMatch) {
        passed++;
      } else {
        failed++;
      }
      
      console.log('');
    } catch (error) {
      console.log(`❌ FAIL ${test.name}`);
      console.log(`   Error: ${error.message}`);
      console.log('');
      failed++;
    }
  }

  console.log(`\n📊 Test Results: ${passed} passed, ${failed} failed`);
  
  if (failed === 0) {
    console.log('🎉 All tests passed! API is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Check the server configuration.');
  }
}

// Run tests
testEndpoints().catch(console.error);