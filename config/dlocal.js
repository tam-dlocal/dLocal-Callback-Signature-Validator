const crypto = require('crypto');
require('dotenv').config();

const config = {
  apiUrl: process.env.DLOCAL_API_URL || 'https://api.dlocal.com',
  xLogin: process.env.DLOCAL_X_LOGIN,
  xTransKey: process.env.DLOCAL_X_TRANS_KEY,
  secretKey: process.env.DLOCAL_SECRET_KEY,
  notificationUrl: process.env.NOTIFICATION_URL,
  callbackUrl: process.env.CALLBACK_URL
};

/**
 * Generate HMAC-SHA256 signature for dLocal API requests
 * @param {string} xLogin - X-Login header value
 * @param {string} xDate - X-Date header value (ISO string)
 * @param {string} requestBody - JSON request body as string
 * @param {string} secretKey - Secret key for signing
 * @returns {string} - Hex encoded signature
 */
function generateSignature(xLogin, xDate, requestBody, secretKey) {
  const stringToSign = xLogin + xDate + requestBody;
  const keyBytes = Buffer.from(secretKey, 'utf-8');
  const signature = crypto
    .createHmac('sha256', keyBytes)
    .update(stringToSign, 'utf8')
    .digest('hex');
  
  return signature;
}

/**
 * Validate callback signature from dLocal
 * @param {string} xLogin - X-Login value
 * @param {string} date - Date from callback POST
 * @param {string} status - Status from callback POST
 * @param {string} paymentId - Payment ID from callback POST
 * @param {string} receivedSignature - Signature from callback POST
 * @param {string} secretKey - Secret key for validation
 * @returns {boolean} - True if signature is valid
 */
function validateCallbackSignature(xLogin, date, status, paymentId, receivedSignature, secretKey) {
  // dLocal expects proper JSON format with quoted keys and values
  const requestBody = `{"status":"${status}","paymentId":"${paymentId}"}`;
  const stringToSign = xLogin + date + requestBody;
  const keyBytes = Buffer.from(secretKey, 'utf-8');
  const expectedSignature = crypto
    .createHmac('sha256', keyBytes)
    .update(stringToSign, 'utf8')
    .digest('hex')
    .toUpperCase();
  
  console.log('🔍 Callback Signature Validation:');
  console.log(`   Request Body: ${requestBody}`);
  console.log(`   String to sign: ${stringToSign}`);
  console.log(`   Expected signature: ${expectedSignature}`);
  console.log(`   Received signature: ${receivedSignature}`);
  console.log(`   Match: ${expectedSignature === receivedSignature ? '✅' : '❌'}`);
  
  return expectedSignature === receivedSignature;
}

/**
 * Generate headers for dLocal API requests
 * @param {string} requestBody - JSON request body as string
 * @returns {object} - Headers object
 */
function generateHeaders(requestBody) {
  // Ensure we have all required config values
  if (!config.xLogin || !config.xTransKey || !config.secretKey) {
    throw new Error('Missing required dLocal configuration: X-Login, X-Trans-Key, or Secret Key');
  }

  // Generate date in the correct format
  const xDate = new Date().toISOString();
  
  // Generate signature
  const signature = generateSignature(config.xLogin, xDate, requestBody, config.secretKey);
  
  // Debug logging (can be removed in production)
  console.log('🔐 Signature Debug:');
  console.log(`   X-Login: ${config.xLogin}`);
  console.log(`   X-Date: ${xDate}`);
  console.log(`   Generated Signature: ${signature.substring(0, 20)}...`);
  
  return {
    "X-Date": xDate,
    "X-Login": config.xLogin,
    "X-Trans-Key": config.xTransKey,
    "Content-Type": "application/json",
    "X-Version": "2.1",
    "User-Agent": "PixPaymentApp/1.0",
    "Authorization": `V2-HMAC-SHA256, Signature: ${signature}`
  };
}

module.exports = {
  config,
  generateSignature,
  validateCallbackSignature,
  generateHeaders
}; 