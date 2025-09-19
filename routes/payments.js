const express = require('express');
const router = express.Router();
const { createPixPayment, createDirectPixPayment, getPaymentStatus } = require('../services/paymentService');
const { validateCallbackSignature, config } = require('../config/dlocal');

// In-memory storage for demo purposes (use a database in production)
const payments = new Map();

/**
 * Create a new Pix payment (redirect flow)
 */
router.post('/create', async (req, res) => {
  try {
    const { amount, payerName, payerEmail, payerDocument, description } = req.body;

    // Validate required fields
    if (!amount || !payerName || !payerEmail || !payerDocument) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: amount, payerName, payerEmail, payerDocument'
      });
    }

    // Validate Brazilian CPF format (basic validation)
    if (!/^\d{11}$/.test(payerDocument)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid document format. CPF must be 11 digits.'
      });
    }

    const paymentData = {
      amount,
      payerName,
      payerEmail,
      payerDocument,
      description
    };

    const result = await createPixPayment(paymentData);

    if (result.success) {
      // Store payment info for callback validation
      payments.set(result.data.id, {
        ...result.data,
        createdAt: new Date(),
        lastUpdated: new Date()
      });

      res.json({
        success: true,
        payment: result.data,
        redirectUrl: result.data.redirect_url
      });
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Error in create payment route:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * Create a direct Pix payment (for QR code)
 */
router.post('/create-direct', async (req, res) => {
  try {
    const { amount, payerName, payerEmail, payerDocument, description } = req.body;

    // Validate required fields
    if (!amount || !payerName || !payerEmail || !payerDocument) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: amount, payerName, payerEmail, payerDocument'
      });
    }

    // Validate Brazilian CPF format (basic validation)
    if (!/^\d{11}$/.test(payerDocument)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid document format. CPF must be 11 digits.'
      });
    }

    const paymentData = {
      amount,
      payerName,
      payerEmail,
      payerDocument,
      description
    };

    const result = await createDirectPixPayment(paymentData);

    if (result.success) {
      // Store payment info
      payments.set(result.data.id, {
        ...result.data,
        createdAt: new Date(),
        lastUpdated: new Date()
      });

      res.json({
        success: true,
        payment: result.data,
        qrCode: result.data.ticket?.barcode,
        pixCode: result.data.ticket?.number,
        expirationDate: result.data.ticket?.expiration_date
      });
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Error in create direct payment route:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * Get payment status
 */
router.get('/status/:paymentId', async (req, res) => {
  try {
    const { paymentId } = req.params;

    const result = await getPaymentStatus(paymentId);

    if (result.success) {
      // Update local storage
      if (payments.has(paymentId)) {
        const existingPayment = payments.get(paymentId);
        payments.set(paymentId, {
          ...existingPayment,
          ...result.data,
          lastUpdated: new Date()
        });
      }

      res.json({
        success: true,
        payment: result.data
      });
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Error in get payment status route:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * Get all payments (for demo purposes)
 */
router.get('/list', (req, res) => {
  const paymentList = Array.from(payments.values());
  res.json({
    success: true,
    payments: paymentList
  });
});

/**
 * Callback handler for redirect flow
 * This endpoint receives POST requests from dLocal after payment completion
 */
router.post('/callback', (req, res) => {
  try {
    const { paymentId, status, signature, date } = req.body;

    console.log('Received callback:', { paymentId, status, signature, date });

    // Validate required callback parameters
    if (!paymentId || !status || !signature || !date) {
      console.error('Missing callback parameters');
      return res.status(400).json({
        success: false,
        error: 'Missing required callback parameters'
      });
    }

    // Validate signature
    const isValidSignature = validateCallbackSignature(
      config.xLogin,
      date,
      status,
      paymentId,
      signature,
      config.secretKey
    );

    if (!isValidSignature) {
      console.error('Invalid callback signature');
      return res.status(401).json({
        success: false,
        error: 'Invalid signature'
      });
    }

    console.log('Callback signature validated successfully');

    // Update payment status in local storage
    if (payments.has(paymentId)) {
      const existingPayment = payments.get(paymentId);
      payments.set(paymentId, {
        ...existingPayment,
        status: status,
        lastUpdated: new Date(),
        callbackReceived: true
      });
    }

    // Important: Don't rely solely on callback status
    // Fetch the actual payment status from dLocal API
    getPaymentStatus(paymentId).then(result => {
      if (result.success) {
        console.log(`Payment ${paymentId} actual status: ${result.data.status}`);
        
        // Update with actual status from API
        if (payments.has(paymentId)) {
          const existingPayment = payments.get(paymentId);
          payments.set(paymentId, {
            ...existingPayment,
            ...result.data,
            lastUpdated: new Date(),
            callbackReceived: true
          });
        }
      }
    }).catch(error => {
      console.error('Error fetching payment status after callback:', error);
    });

    // Respond to dLocal that callback was received
    res.status(200).json({
      success: true,
      message: 'Callback received and processed'
    });

  } catch (error) {
    console.error('Error in callback handler:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

module.exports = router; 