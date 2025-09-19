const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const { config, generateHeaders } = require('../config/dlocal');

/**
 * Create a Pix payment using dLocal API
 * @param {object} paymentData - Payment information
 * @returns {object} - Payment response from dLocal
 */
async function createPixPayment(paymentData) {
  const {
    amount,
    payerName,
    payerEmail,
    payerDocument,
    description = 'Pix Payment',
    orderId = uuidv4()
  } = paymentData;

  const requestBody = {
    amount: parseFloat(amount),
    currency: 'BRL',
    country: 'BR',
    payment_method_id: 'PQ', // Pix payment method ID
    payment_method_flow: 'REDIRECT',
    payer: {
      name: payerName,
      email: payerEmail,
      document: payerDocument
    },
    order_id: orderId,
    description: description,
    notification_url: config.notificationUrl,
    callback_url: config.callbackUrl
  };

  // Generate signature using JSON string but send the object
  const requestBodyString = JSON.stringify(requestBody);
  const headers = generateHeaders(requestBodyString);

  console.log('📤 Making payment request to dLocal:');
  console.log(`   URL: ${config.apiUrl}/payments`);

  try {
    const response = await axios.post(
      `${config.apiUrl}/payments`,
      requestBody, // Send the JavaScript object, not the JSON string
      { headers }
    );

    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    console.error('Error creating Pix payment:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data || { message: error.message }
    };
  }
}

/**
 * Get payment status from dLocal API
 * @param {string} paymentId - Payment ID to check
 * @returns {object} - Payment status response
 */
async function getPaymentStatus(paymentId) {
  const requestBodyString = '';
  const headers = generateHeaders(requestBodyString);

  try {
    const response = await axios.get(
      `${config.apiUrl}/payments/${paymentId}`,
      { headers }
    );

    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    console.error('Error getting payment status:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data || { message: error.message }
    };
  }
}

/**
 * Create a direct Pix payment (for QR code generation)
 * @param {object} paymentData - Payment information
 * @returns {object} - Payment response with QR code
 */
async function createDirectPixPayment(paymentData) {
  const {
    amount,
    payerName,
    payerEmail,
    payerDocument,
    description = 'Pix Payment',
    orderId = uuidv4()
  } = paymentData;

  const requestBody = {
    amount: parseFloat(amount),
    currency: 'BRL',
    country: 'BR',
    payment_method_id: 'PQ', // Pix payment method ID
    payment_method_flow: 'DIRECT',
    payer: {
      name: payerName,
      email: payerEmail,
      document: payerDocument
    },
    order_id: orderId,
    description: description,
    notification_url: config.notificationUrl,
    callback_url: config.callbackUrl
  };

  // Generate signature using JSON string but send the object
  const requestBodyString = JSON.stringify(requestBody);
  const headers = generateHeaders(requestBodyString);

  try {
    const response = await axios.post(
      `${config.apiUrl}/payments`,
      requestBody, // Send the JavaScript object, not the JSON string
      { headers }
    );

    return {
      success: true,
      data: response.data
    };
  } catch (error) {
    console.error('Error creating direct Pix payment:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data || { message: error.message }
    };
  }
}

module.exports = {
  createPixPayment,
  createDirectPixPayment,
  getPaymentStatus
}; 