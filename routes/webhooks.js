const express = require('express');
const router = express.Router();
const { getPaymentStatus } = require('../services/paymentService');

/**
 * Webhook handler for dLocal notifications
 * This endpoint receives asynchronous notifications about payment status changes
 */
router.post('/notification', async (req, res) => {
  try {
    console.log('Received webhook notification:', req.body);
    console.log('Webhook headers:', req.headers);

    const { id: paymentId, status, type } = req.body;

    if (!paymentId) {
      console.error('Missing payment ID in webhook');
      return res.status(400).json({
        success: false,
        error: 'Missing payment ID'
      });
    }

    // Log the notification
    console.log(`Webhook notification: Payment ${paymentId} status changed to ${status} (type: ${type})`);

    // Fetch the latest payment status from dLocal API to ensure accuracy
    const result = await getPaymentStatus(paymentId);

    if (result.success) {
      console.log(`Verified payment ${paymentId} status: ${result.data.status}`);
      
      // Here you would typically update your database with the new status
      // For this demo, we'll just log the information
      console.log('Payment details:', {
        id: result.data.id,
        status: result.data.status,
        amount: result.data.amount,
        currency: result.data.currency,
        order_id: result.data.order_id,
        created_date: result.data.created_date
      });

      // Process based on status
      switch (result.data.status) {
        case 'APPROVED':
          console.log(`✅ Payment ${paymentId} was approved!`);
          // Handle successful payment (e.g., fulfill order, send confirmation email)
          break;
        case 'REJECTED':
          console.log(`❌ Payment ${paymentId} was rejected.`);
          // Handle rejected payment (e.g., notify user, cancel order)
          break;
        case 'PENDING':
          console.log(`⏳ Payment ${paymentId} is still pending.`);
          // Handle pending payment (e.g., show waiting status)
          break;
        case 'COMPLETED':
          console.log(`🔄 Payment ${paymentId} completed 3DS authentication.`);
          // Handle 3DS completion (card payments only)
          break;
        default:
          console.log(`ℹ️ Payment ${paymentId} has status: ${result.data.status}`);
      }
    } else {
      console.error('Failed to fetch payment status:', result.error);
    }

    // Always respond with 200 to acknowledge receipt
    res.status(200).json({
      success: true,
      message: 'Notification received and processed'
    });

  } catch (error) {
    console.error('Error in webhook handler:', error);
    
    // Still respond with 200 to prevent dLocal from retrying
    res.status(200).json({
      success: false,
      error: 'Internal server error',
      message: 'Notification acknowledged but processing failed'
    });
  }
});

/**
 * Health check endpoint for webhook
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Webhook endpoint is healthy',
    timestamp: new Date().toISOString()
  });
});

module.exports = router; 