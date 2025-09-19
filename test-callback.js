const axios = require('axios');
const crypto = require('crypto');
require('dotenv').config();

// Test configuration
const TEST_CONFIG = {
  serverUrl: process.env.BASE_URL || 'http://localhost:3000',
  xLogin: process.env.DLOCAL_X_LOGIN || 'test_login',
  secretKey: process.env.DLOCAL_SECRET_KEY || 'test_secret_key'
};

/**
 * Generate callback signature for testing
 */
function generateCallbackSignature(xLogin, date, status, paymentId, secretKey) {
  const requestBody = `{status:${status},paymentId:${paymentId}}`;
  const stringToSign = xLogin + date + requestBody;
  const signature = crypto
    .createHmac('sha256', secretKey)
    .update(stringToSign, 'utf8')
    .digest('base64');
  
  return signature;
}

/**
 * Test callback signature validation
 */
async function testCallbackValidation() {
  console.log('🧪 Testing Callback Signature Validation\n');
  
  const testCases = [
    {
      name: 'Valid APPROVED callback',
      paymentId: 'D-4-086e1efe-c391-4226-992f-5e1d8664a297',
      status: 'APPROVED',
      date: new Date().toISOString(),
      shouldPass: true
    },
    {
      name: 'Valid REJECTED callback',
      paymentId: 'D-4-123e4567-e89b-12d3-a456-426614174000',
      status: 'REJECTED',
      date: new Date().toISOString(),
      shouldPass: true
    },
    {
      name: 'Valid PENDING callback',
      paymentId: 'D-4-987fcdeb-51a2-4b3c-9d8e-123456789abc',
      status: 'PENDING',
      date: new Date().toISOString(),
      shouldPass: true
    },
    {
      name: 'Invalid signature (tampered status)',
      paymentId: 'D-4-086e1efe-c391-4226-992f-5e1d8664a297',
      status: 'APPROVED',
      date: new Date().toISOString(),
      shouldPass: false,
      tamperSignature: true
    }
  ];

  for (const testCase of testCases) {
    console.log(`\n📋 Test: ${testCase.name}`);
    console.log(`   Payment ID: ${testCase.paymentId}`);
    console.log(`   Status: ${testCase.status}`);
    console.log(`   Date: ${testCase.date}`);
    
    // Generate signature
    let signature = generateCallbackSignature(
      TEST_CONFIG.xLogin,
      testCase.date,
      testCase.status,
      testCase.paymentId,
      TEST_CONFIG.secretKey
    );
    
    // Tamper with signature for invalid test
    if (testCase.tamperSignature) {
      signature = signature.slice(0, -5) + 'XXXXX';
      console.log(`   🔧 Signature tampered for testing`);
    }
    
    console.log(`   Signature: ${signature.substring(0, 20)}...`);
    
    const callbackData = {
      paymentId: testCase.paymentId,
      status: testCase.status,
      signature: signature,
      date: testCase.date
    };
    
    try {
      const response = await axios.post(
        `${TEST_CONFIG.serverUrl}/api/payments/callback`,
        callbackData,
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );
      
      if (testCase.shouldPass) {
        console.log(`   ✅ PASS: Callback accepted (${response.status})`);
        console.log(`   Response: ${response.data.message}`);
      } else {
        console.log(`   ❌ UNEXPECTED: Should have been rejected but was accepted`);
      }
      
    } catch (error) {
      if (!testCase.shouldPass && error.response?.status === 401) {
        console.log(`   ✅ PASS: Callback correctly rejected (Invalid signature)`);
      } else {
        console.log(`   ❌ FAIL: Unexpected error`);
        console.log(`   Error: ${error.response?.data?.error || error.message}`);
      }
    }
  }
}

/**
 * Test webhook notification
 */
async function testWebhookNotification() {
  console.log('\n\n🔔 Testing Webhook Notification\n');
  
  const webhookData = {
    id: 'D-4-086e1efe-c391-4226-992f-5e1d8664a297',
    status: 'APPROVED',
    type: 'payment',
    amount: 100.00,
    currency: 'BRL'
  };
  
  try {
    const response = await axios.post(
      `${TEST_CONFIG.serverUrl}/webhook/notification`,
      webhookData,
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log(`✅ Webhook notification sent successfully`);
    console.log(`Response: ${response.data.message}`);
    
  } catch (error) {
    console.log(`❌ Webhook notification failed`);
    console.log(`Error: ${error.response?.data?.error || error.message}`);
  }
}

/**
 * Main test function
 */
async function runTests() {
  console.log('🚀 dLocal Callback & Webhook Testing Suite');
  console.log('==========================================');
  console.log(`Server URL: ${TEST_CONFIG.serverUrl}`);
  console.log(`X-Login: ${TEST_CONFIG.xLogin}`);
  console.log(`Secret Key: ${TEST_CONFIG.secretKey.substring(0, 10)}...`);
  
  // Check if server is running
  try {
    await axios.get(`${TEST_CONFIG.serverUrl}/health`);
    console.log('✅ Server is running\n');
  } catch (error) {
    console.log('❌ Server is not running. Please start the server first:');
    console.log('   npm start');
    return;
  }
  
  await testCallbackValidation();
  await testWebhookNotification();
  
  console.log('\n\n🎉 Testing completed!');
  console.log('\nTo test the full flow:');
  console.log('1. Go to http://localhost:3000');
  console.log('2. Create a payment using the web interface');
  console.log('3. Click the redirect URL to go to dLocal\'s payment page');
  console.log('4. Complete or cancel the payment');
  console.log('5. You\'ll be redirected back to the callback URL');
  console.log('6. Check the server console for signature validation logs');
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = {
  generateCallbackSignature,
  testCallbackValidation,
  testWebhookNotification,
  runTests
}; 