const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Import routes
const paymentRoutes = require('./routes/payments');
const webhookRoutes = require('./routes/webhooks');

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/payments', paymentRoutes);
app.use('/webhook', webhookRoutes);

// Callback routes (for redirect flow)
// GET route for user redirects from dLocal payment page
app.get('/callback', async (req, res) => {
  const { paymentId, status } = req.query;
  
  console.log('User redirect callback received:', { paymentId, status });
  
  let paymentDetails = null;
  let actualStatus = status;
  
  // Fetch the actual payment status from dLocal API for verification
  if (paymentId) {
    try {
      const { getPaymentStatus } = require('./services/paymentService');
      const result = await getPaymentStatus(paymentId);
      if (result.success) {
        paymentDetails = result.data;
        actualStatus = result.data.status;
        console.log(`✅ Verified payment ${paymentId} actual status: ${actualStatus}`);
      }
    } catch (error) {
      console.error('Error fetching payment status:', error);
    }
  }
  
  // Determine the result message and styling
  let statusClass = 'pending';
  let statusIcon = '⏳';
  let statusMessage = 'Payment status is pending';
  let statusDescription = 'Please wait while we confirm your payment.';
  
  switch (actualStatus) {
    case 'APPROVED':
    case 'PAID':
      statusClass = 'success';
      statusIcon = '✅';
      statusMessage = 'Payment Successful!';
      statusDescription = 'Your payment has been processed successfully.';
      break;
    case 'REJECTED':
    case 'DECLINED':
      statusClass = 'error';
      statusIcon = '❌';
      statusMessage = 'Payment Failed';
      statusDescription = 'Your payment could not be processed. Please try again.';
      break;
    case 'PENDING':
      statusClass = 'pending';
      statusIcon = '⏳';
      statusMessage = 'Payment Pending';
      statusDescription = 'Your payment is being processed. You will receive confirmation shortly.';
      break;
    case 'CANCELLED':
    case 'CANCELED':
      statusClass = 'warning';
      statusIcon = '⚠️';
      statusMessage = 'Payment Cancelled';
      statusDescription = 'The payment was cancelled. You can try again if needed.';
      break;
    default:
      statusClass = 'info';
      statusIcon = 'ℹ️';
      statusMessage = 'Payment Status Unknown';
      statusDescription = `Current status: ${actualStatus || 'Unknown'}`;
  }
  
  res.send(`
         <!DOCTYPE html>
     <html lang="pt-BR">
     <head>
         <meta charset="UTF-8">
         <meta name="viewport" content="width=device-width, initial-scale=1.0">
         <title>Resultado do Pagamento</title>
         <style>
             body {
                 font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                 background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                 min-height: 100vh;
                 display: flex;
                 align-items: center;
                 justify-content: center;
                 margin: 0;
                 padding: 20px;
             }
             .container {
                 background: white;
                 padding: 40px;
                 border-radius: 20px;
                 box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
                 text-align: center;
                 max-width: 600px;
                 width: 100%;
             }
             .status-icon {
                 font-size: 4rem;
                 margin-bottom: 20px;
             }
             .success { color: #28a745; }
             .pending { color: #ffc107; }
             .error { color: #dc3545; }
             .warning { color: #fd7e14; }
             .info { color: #17a2b8; }
             .status-message {
                 font-size: 1.8rem;
                 font-weight: 600;
                 margin-bottom: 10px;
             }
             .status-description {
                 font-size: 1.1rem;
                 color: #666;
                 margin-bottom: 30px;
             }
             .payment-details {
                 background: #f8f9fa;
                 padding: 20px;
                 border-radius: 10px;
                 margin: 20px 0;
                 text-align: left;
             }
             .detail-row {
                 display: flex;
                 justify-content: space-between;
                 margin-bottom: 10px;
                 padding: 8px 0;
                 border-bottom: 1px solid #e0e0e0;
             }
             .detail-row:last-child {
                 border-bottom: none;
             }
             .btn {
                 background: linear-gradient(135deg, #32cd32 0%, #228b22 100%);
                 color: white;
                 border: none;
                 padding: 15px 30px;
                 border-radius: 10px;
                 font-size: 1.1rem;
                 font-weight: 600;
                 cursor: pointer;
                 text-decoration: none;
                 display: inline-block;
                 margin: 10px;
             }
             .btn-secondary {
                 background: linear-gradient(135deg, #6c757d 0%, #495057 100%);
             }
         </style>
     </head>
     <body>
         <div class="container">
             <div class="status-icon">${statusIcon}</div>
             <h1 class="status-message ${statusClass}">${statusMessage}</h1>
             <p class="status-description">${statusDescription}</p>
             
             ${paymentId ? `
                 <div class="payment-details">
                     <h3>Detalhes do Pagamento</h3>
                     <div class="detail-row">
                         <span><strong>Payment ID:</strong></span>
                         <span>${paymentId}</span>
                     </div>
                     <div class="detail-row">
                         <span><strong>Status:</strong></span>
                         <span class="${statusClass}">${actualStatus}</span>
                     </div>
                     ${paymentDetails ? `
                         <div class="detail-row">
                             <span><strong>Valor:</strong></span>
                             <span>R$ ${paymentDetails.amount}</span>
                         </div>
                         <div class="detail-row">
                             <span><strong>Moeda:</strong></span>
                             <span>${paymentDetails.currency}</span>
                         </div>
                         <div class="detail-row">
                             <span><strong>Order ID:</strong></span>
                             <span>${paymentDetails.order_id}</span>
                         </div>
                         <div class="detail-row">
                             <span><strong>Criado em:</strong></span>
                             <span>${new Date(paymentDetails.created_date).toLocaleString('pt-BR')}</span>
                         </div>
                     ` : ''}
                 </div>
             ` : `
                 <div class="payment-details">
                     <p>⚠️ Informações do pagamento não disponíveis.</p>
                 </div>
             `}
             
             <div>
                 <a href="/" class="btn">🏠 Voltar ao Início</a>
                 ${paymentId ? `<a href="/api/payments/status/${paymentId}" class="btn btn-secondary" target="_blank">🔍 Verificar Status</a>` : ''}
             </div>
         </div>
         
         <script>
             // Auto-refresh parent window if opened as popup
             if (window.opener && window.opener.loadPayments) {
                 window.opener.loadPayments();
             }
             
             // Auto-close popup after 10 seconds if opened as popup
             if (window.opener) {
                 setTimeout(() => {
                     window.close();
                 }, 10000);
             }
         </script>
     </body>
     </html>
  `);
});

// POST route for dLocal callback with signature validation
app.post('/callback', async (req, res) => {
  const { paymentId, status, signature, date } = req.body;
  
  console.log('🔔 dLocal POST callback received:', { paymentId, status, signature, date });
  
  let validationResult = {
    success: false,
    signatureValid: false,
    missingParams: [],
    paymentDetails: null,
    error: null
  };

  // Check for missing parameters
  const requiredParams = ['paymentId', 'status', 'signature', 'date'];
  const missingParams = requiredParams.filter(param => !req.body[param]);
  
  if (missingParams.length > 0) {
    console.error('❌ Missing callback parameters:', missingParams);
    validationResult.missingParams = missingParams;
    validationResult.error = `Missing required parameters: ${missingParams.join(', ')}`;
  } else {
    // Validate signature
    const { validateCallbackSignature, config } = require('./config/dlocal');
    const isValidSignature = validateCallbackSignature(
      config.xLogin,
      date,
      status,
      paymentId,
      signature,
      config.secretKey
    );

    validationResult.signatureValid = isValidSignature;

    if (isValidSignature) {
      console.log('✅ Callback signature validated successfully');
      validationResult.success = true;
      
      // Fetch payment details for display
      try {
        const { getPaymentStatus } = require('./services/paymentService');
        const result = await getPaymentStatus(paymentId);
        if (result.success) {
          validationResult.paymentDetails = result.data;
        }
      } catch (error) {
        console.error('Error fetching payment details:', error);
      }

      // Process the callback (update database, send notifications, etc.)
      console.log(`📊 Payment ${paymentId} status updated to: ${status}`);
    } else {
      console.error('❌ Invalid callback signature');
      validationResult.error = 'Invalid signature';
    }
  }

  // Return visual page instead of JSON
  res.send(`
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>dLocal Callback Validation</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                min-height: 100vh;
                margin: 0;
                padding: 20px;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .container {
                background: white;
                padding: 40px;
                border-radius: 20px;
                box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
                max-width: 800px;
                width: 100%;
            }
            .header {
                text-align: center;
                margin-bottom: 30px;
            }
            .status-icon {
                font-size: 4rem;
                margin-bottom: 15px;
            }
            .title {
                font-size: 2rem;
                font-weight: 600;
                margin-bottom: 10px;
            }
            .subtitle {
                font-size: 1.1rem;
                color: #666;
                margin-bottom: 30px;
            }
            .validation-section {
                background: #f8f9fa;
                padding: 25px;
                border-radius: 15px;
                margin-bottom: 25px;
                border-left: 5px solid;
            }
            .success {
                color: #28a745;
                border-left-color: #28a745;
                background: #d4edda;
            }
            .error {
                color: #dc3545;
                border-left-color: #dc3545;
                background: #f8d7da;
            }
            .warning {
                color: #fd7e14;
                border-left-color: #fd7e14;
                background: #fff3cd;
            }
            .info {
                color: #17a2b8;
                border-left-color: #17a2b8;
                background: #d1ecf1;
            }
            .validation-item {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 15px;
                padding: 10px 0;
                border-bottom: 1px solid rgba(0,0,0,0.1);
            }
            .validation-item:last-child {
                border-bottom: none;
                margin-bottom: 0;
            }
            .validation-label {
                font-weight: 600;
                font-size: 1.1rem;
            }
            .validation-value {
                font-family: monospace;
                background: rgba(0,0,0,0.05);
                padding: 5px 10px;
                border-radius: 5px;
                word-break: break-all;
                max-width: 60%;
                text-align: right;
            }
            .badge {
                display: inline-block;
                padding: 5px 12px;
                border-radius: 20px;
                font-size: 0.9rem;
                font-weight: 600;
                text-transform: uppercase;
            }
            .badge-success {
                background: #28a745;
                color: white;
            }
            .badge-error {
                background: #dc3545;
                color: white;
            }
            .badge-warning {
                background: #fd7e14;
                color: white;
            }
            .payment-details {
                background: #f8f9fa;
                padding: 20px;
                border-radius: 10px;
                margin-top: 20px;
            }
            .detail-row {
                display: flex;
                justify-content: space-between;
                margin-bottom: 10px;
                padding: 8px 0;
                border-bottom: 1px solid #e0e0e0;
            }
            .detail-row:last-child {
                border-bottom: none;
            }
            .btn {
                background: linear-gradient(135deg, #32cd32 0%, #228b22 100%);
                color: white;
                border: none;
                padding: 12px 25px;
                border-radius: 8px;
                font-size: 1rem;
                font-weight: 600;
                cursor: pointer;
                text-decoration: none;
                display: inline-block;
                margin: 10px 5px;
                transition: transform 0.2s ease;
            }
            .btn:hover {
                transform: translateY(-2px);
            }
            .btn-secondary {
                background: linear-gradient(135deg, #6c757d 0%, #495057 100%);
            }
            .timestamp {
                color: #666;
                font-size: 0.9rem;
                text-align: center;
                margin-top: 20px;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <div class="status-icon">${validationResult.success ? '✅' : '❌'}</div>
                <h1 class="title">dLocal Callback Validation</h1>
                <p class="subtitle">Signature validation and payment processing results</p>
            </div>

            <div class="validation-section ${validationResult.success ? 'success' : 'error'}">
                <div class="validation-item">
                    <span class="validation-label">Overall Status:</span>
                    <span class="badge ${validationResult.success ? 'badge-success' : 'badge-error'}">
                        ${validationResult.success ? 'SUCCESS' : 'FAILED'}
                    </span>
                </div>
                
                <div class="validation-item">
                    <span class="validation-label">Signature Valid:</span>
                    <span class="badge ${validationResult.signatureValid ? 'badge-success' : 'badge-error'}">
                        ${validationResult.signatureValid ? 'VALID' : 'INVALID'}
                    </span>
                </div>

                ${validationResult.missingParams.length > 0 ? `
                    <div class="validation-item">
                        <span class="validation-label">Missing Parameters:</span>
                        <span class="badge badge-warning">${validationResult.missingParams.join(', ')}</span>
                    </div>
                ` : ''}

                ${validationResult.error ? `
                    <div class="validation-item">
                        <span class="validation-label">Error:</span>
                        <span class="validation-value" style="color: #dc3545;">${validationResult.error}</span>
                    </div>
                ` : ''}
            </div>

            <div class="validation-section info">
                <h3 style="margin-top: 0;">Callback Details</h3>
                
                <div class="validation-item">
                    <span class="validation-label">Payment ID:</span>
                    <span class="validation-value">${paymentId || 'N/A'}</span>
                </div>
                
                <div class="validation-item">
                    <span class="validation-label">Status:</span>
                    <span class="validation-value">${status || 'N/A'}</span>
                </div>
                
                <div class="validation-item">
                    <span class="validation-label">Signature:</span>
                    <span class="validation-value">${signature ? signature.substring(0, 32) + '...' : 'N/A'}</span>
                </div>
                
                <div class="validation-item">
                    <span class="validation-label">Date:</span>
                    <span class="validation-value">${date || 'N/A'}</span>
                </div>
            </div>

            ${validationResult.paymentDetails ? `
                <div class="payment-details">
                    <h3>Payment Details (Verified from dLocal API)</h3>
                    <div class="detail-row">
                        <span><strong>Payment ID:</strong></span>
                        <span>${validationResult.paymentDetails.id}</span>
                    </div>
                    <div class="detail-row">
                        <span><strong>Current Status:</strong></span>
                        <span><strong>${validationResult.paymentDetails.status}</strong></span>
                    </div>
                    <div class="detail-row">
                        <span><strong>Amount:</strong></span>
                        <span>R$ ${validationResult.paymentDetails.amount}</span>
                    </div>
                    <div class="detail-row">
                        <span><strong>Currency:</strong></span>
                        <span>${validationResult.paymentDetails.currency}</span>
                    </div>
                    <div class="detail-row">
                        <span><strong>Order ID:</strong></span>
                        <span>${validationResult.paymentDetails.order_id}</span>
                    </div>
                    <div class="detail-row">
                        <span><strong>Created:</strong></span>
                        <span>${new Date(validationResult.paymentDetails.created_date).toLocaleString('pt-BR')}</span>
                    </div>
                    <div class="detail-row">
                        <span><strong>Status Detail:</strong></span>
                        <span>${validationResult.paymentDetails.status_detail}</span>
                    </div>
                </div>
            ` : ''}

            <div style="text-align: center; margin-top: 30px;">
                <a href="/" class="btn">🏠 Home</a>
                <a href="/api/payments/list" class="btn btn-secondary" target="_blank">📋 View All Payments</a>
                ${paymentId ? `<a href="/api/payments/status/${paymentId}" class="btn btn-secondary" target="_blank">🔍 Check Status</a>` : ''}
            </div>

            <div class="timestamp">
                Processed at: ${new Date().toLocaleString('pt-BR')}
            </div>
        </div>
    </body>
    </html>
  `);
});

// Test callback validation page
app.get('/test-callback', (req, res) => {
  // Simulate a callback for testing the visual page
  const testCallback = {
    paymentId: 'TEST-123-456-789',
    status: 'APPROVED',
    signature: 'TEST_SIGNATURE_FOR_DEMO_PURPOSES_ONLY',
    date: new Date().toISOString()
  };
  
  // Redirect to POST callback with test data
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>Test Callback</title>
        <style>
            body { font-family: Arial, sans-serif; padding: 40px; text-align: center; }
            .btn { background: #007bff; color: white; padding: 15px 30px; border: none; border-radius: 5px; cursor: pointer; font-size: 16px; margin: 10px; }
        </style>
    </head>
    <body>
        <h1>Test dLocal Callback Validation</h1>
        <p>Click the buttons below to test different callback scenarios:</p>
        
        <form method="POST" action="/callback" style="display: inline;">
            <input type="hidden" name="paymentId" value="TEST-123-VALID-SIGNATURE">
            <input type="hidden" name="status" value="APPROVED">
            <input type="hidden" name="signature" value="VALID_TEST_SIGNATURE">
            <input type="hidden" name="date" value="${new Date().toISOString()}">
            <button type="submit" class="btn">✅ Test Valid Callback</button>
        </form>
        
        <form method="POST" action="/callback" style="display: inline;">
            <input type="hidden" name="paymentId" value="TEST-456-INVALID-SIGNATURE">
            <input type="hidden" name="status" value="REJECTED">
            <input type="hidden" name="signature" value="INVALID_SIGNATURE_TEST">
            <input type="hidden" name="date" value="${new Date().toISOString()}">
            <button type="submit" class="btn" style="background: #dc3545;">❌ Test Invalid Signature</button>
        </form>
        
        <form method="POST" action="/callback" style="display: inline;">
            <input type="hidden" name="paymentId" value="">
            <input type="hidden" name="status" value="PENDING">
            <input type="hidden" name="signature" value="TEST_SIGNATURE">
            <input type="hidden" name="date" value="">
            <button type="submit" class="btn" style="background: #fd7e14;">⚠️ Test Missing Params</button>
        </form>
        
        <br><br>
        <a href="/" style="color: #007bff; text-decoration: none;">← Back to Home</a>
    </body>
    </html>
  `);
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0'
  });
});

// Root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not found',
    message: `Route ${req.method} ${req.path} not found`
  });
});

// Start server
app.listen(PORT, () => {
  const baseUrl = process.env.BASE_URL || `http://localhost:${PORT}`;
  const callbackUrl = process.env.CALLBACK_URL || `${baseUrl}/callback`;
  const webhookUrl = process.env.NOTIFICATION_URL || `${baseUrl}/webhook/notification`;
  
  console.log(`🚀 dLocal Pix Payment Server running on port ${PORT}`);
  console.log(`📱 Web interface (local): http://localhost:${PORT}`);
  console.log(`🌐 Web interface (public): ${baseUrl}`);
  console.log(`🔗 Callback URL: ${callbackUrl}`);
  console.log(`📡 Webhook URL: ${webhookUrl}`);
  console.log(`💡 Health check: ${baseUrl}/health`);
  
  // Validate environment variables
  const requiredEnvVars = ['DLOCAL_X_LOGIN', 'DLOCAL_X_TRANS_KEY', 'DLOCAL_SECRET_KEY'];
  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0) {
    console.warn(`⚠️  Warning: Missing environment variables: ${missingVars.join(', ')}`);
    console.warn('📝 Please copy .env.example to .env and fill in your dLocal credentials');
  } else {
    console.log('✅ All required environment variables are set');
  }
});

module.exports = app; 