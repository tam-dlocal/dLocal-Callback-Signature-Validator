# dLocal Pix Payment Application

A complete Node.js application for processing Pix payments using dLocal's API with comprehensive callback signature validation.

## 🚀 Features

- **Pix Payment Creation**: Create Pix payments with redirect and direct flows
- **Callback Signature Validation**: Secure HMAC-SHA256 callback validation
- **Visual Callback Interface**: Beautiful web interface for callback validation results
- **Webhook Support**: Handle asynchronous payment notifications
- **Modern UI**: Professional web interface for testing payments
- **Payment Status Verification**: Real-time payment status checking
- **QR Code Generation**: Generate QR codes for direct Pix payments

## 📋 Prerequisites

- Node.js (v14 or higher)
- dLocal merchant account with API credentials
- ngrok or similar tool for webhook testing (optional for local development)

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd dlocal-pix-payment-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your dLocal credentials:
   ```env
   # dLocal API Configuration
   DLOCAL_API_URL=https://sandbox.dlocal.com
   DLOCAL_X_LOGIN=your_x_login_here
   DLOCAL_X_TRANS_KEY=your_x_trans_key_here
   DLOCAL_SECRET_KEY=your_secret_key_here
   
   # Server Configuration
   PORT=3000
   BASE_URL=https://your-ngrok-url.ngrok-free.app
   
   # Application URLs
   NOTIFICATION_URL=https://your-ngrok-url.ngrok-free.app/webhook/notification
   CALLBACK_URL=https://your-ngrok-url.ngrok-free.app/callback
   ```

4. **Start the application**
   ```bash
   # Production mode
   npm start
   
   # Development mode (with auto-reload)
   npm run dev
   ```

## 🌐 Usage

### Web Interface

1. Open your browser and go to `http://localhost:3000`
2. Use the tabs to:
   - **Pagamento Redirect**: Create payments with redirect flow
   - **Pagamento Direto (QR)**: Generate QR codes for direct payments
   - **Consultar Status**: Check payment status by ID
   - **Listar Pagamentos**: View all created payments

### API Endpoints

#### Create Redirect Payment
```bash
POST /api/payments/create
Content-Type: application/json

{
  "amount": 100.00,
  "payerName": "João Silva",
  "payerEmail": "joao@exemplo.com",
  "payerDocument": "12345678901",
  "description": "Test payment"
}
```

#### Create Direct Payment (QR Code)
```bash
POST /api/payments/create-direct
Content-Type: application/json

{
  "amount": 50.00,
  "payerName": "Maria Santos",
  "payerEmail": "maria@exemplo.com",
  "payerDocument": "98765432100",
  "description": "QR Code payment"
}
```

#### Get Payment Status
```bash
GET /api/payments/status/{paymentId}
```

#### List All Payments
```bash
GET /api/payments/list
```

## 🔐 Callback Signature Validation

The application implements secure callback validation as specified by dLocal:

### Callback Parameters
- `paymentId`: The payment ID from dLocal
- `status`: Payment status (APPROVED, REJECTED, PENDING, COMPLETED)
- `signature`: HMAC-SHA256 signature for validation
- `date`: POST request date

### Signature Validation Process
```javascript
const requestBody = `{"status":"${status}","paymentId":"${paymentId}"}`;
const stringToSign = xLogin + date + requestBody;
const keyBytes = Buffer.from(secretKey, 'utf-8');
const expectedSignature = crypto
  .createHmac('sha256', keyBytes)
  .update(stringToSign, 'utf8')
  .digest('hex')
  .toUpperCase();
```

### Visual Callback Validation

The application provides a beautiful visual interface for callback validation at `/callback` that shows:

- ✅ **Overall Status**: SUCCESS/FAILED with color coding
- 🔐 **Signature Validation**: VALID/INVALID badge
- ⚠️ **Missing Parameters**: If any required params are missing
- 📊 **Callback Details**: Payment ID, Status, Signature, Date
- 💳 **Payment Details**: Full payment info fetched from dLocal API

## 📡 Webhook Notifications

Webhook endpoint for asynchronous notifications:
```
POST /webhook/notification
```

The webhook handler:
1. Logs all incoming notifications
2. Fetches latest payment status from dLocal API
3. Processes status changes (APPROVED, REJECTED, PENDING, etc.)
4. Always responds with 200 to acknowledge receipt

## 🧪 Testing

### Local Testing

1. **Start the application**
   ```bash
   npm start
   ```

2. **Test with the web interface**
   - Go to `http://localhost:3000`
   - Create test payments using the forms
   - Monitor console logs for callback/webhook activity

3. **Test callback validation**
   - Go to `http://localhost:3000/test-callback`
   - Test different callback scenarios (valid, invalid signature, missing params)

### Testing with ngrok (for webhooks)

1. **Install ngrok**
   ```bash
   npm install -g ngrok
   ```

2. **Expose your local server**
   ```bash
   ngrok http 3000
   ```

3. **Update your .env file**
   ```env
   BASE_URL=https://your-ngrok-url.ngrok-free.app
   NOTIFICATION_URL=https://your-ngrok-url.ngrok-free.app/webhook/notification
   CALLBACK_URL=https://your-ngrok-url.ngrok-free.app/callback
   ```

4. **Configure webhook URL in dLocal dashboard**
   - Use: `https://your-ngrok-url.ngrok-free.app/webhook/notification`

### Run Tests
```bash
npm test
```

This will test callback signature validation with various scenarios.

## 📁 Project Structure

```
├── config/
│   └── dlocal.js              # dLocal configuration and signature utilities
├── routes/
│   ├── payments.js            # Payment routes (create, status, callback)
│   └── webhooks.js            # Webhook notification handlers
├── services/
│   └── paymentService.js      # Payment service with dLocal API calls
├── public/
│   └── index.html             # Web interface
├── server.js                  # Main Express server
├── test-callback.js           # Callback signature testing utility
├── package.json               # Dependencies and scripts
├── .env.example               # Environment variables template
├── .gitignore                 # Git ignore rules
└── README.md                  # This file
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DLOCAL_API_URL` | dLocal API base URL | Yes |
| `DLOCAL_X_LOGIN` | Your dLocal X-Login | Yes |
| `DLOCAL_X_TRANS_KEY` | Your dLocal X-Trans-Key | Yes |
| `DLOCAL_SECRET_KEY` | Your dLocal Secret Key | Yes |
| `PORT` | Server port | No (default: 3000) |
| `BASE_URL` | Base URL for callbacks | No |
| `NOTIFICATION_URL` | Webhook notification URL | No |
| `CALLBACK_URL` | Payment callback URL | No |

### Payment Method Configuration

- **Payment Method ID**: `PQ` (Pix)
- **Currency**: `BRL` (Brazilian Real)
- **Country**: `BR` (Brazil)
- **Flows**: `REDIRECT` and `DIRECT`

## 🚨 Important Notes

1. **Signature Validation**: Always validate callback signatures to ensure security
2. **Status Verification**: Don't rely solely on callback status - always fetch actual status from dLocal API
3. **Environment Variables**: Never commit `.env` files with real credentials
4. **HTTPS Required**: Use HTTPS for production webhook endpoints
5. **Production Database**: Use a proper database instead of in-memory storage for production

## 📊 Payment Statuses

| Status | Description |
|--------|-------------|
| `PENDING` | Payment is waiting for confirmation |
| `APPROVED` | Payment was approved |
| `REJECTED` | Payment was rejected |
| `COMPLETED` | 3DS authentication completed (cards only) |

## 🛡️ Security Features

- HMAC-SHA256 signature validation for callbacks
- Input validation and sanitization
- Error handling without exposing sensitive information
- Secure header generation for API requests
- Visual callback validation interface

## 🎯 Complete Payment Flow

1. **Create Payment** → User fills form → Gets redirect URL from dLocal
2. **User Payment** → User clicks redirect URL → Goes to dLocal's payment page
3. **Payment Completion** → User completes/cancels payment
4. **User Callback** → dLocal redirects user back with result page
5. **Server Callback** → dLocal sends POST callback with signature validation
6. **Status Verification** → App fetches actual status from dLocal API

## 📞 Support

For dLocal API documentation and support:
- [dLocal Documentation](https://docs.dlocal.com/)
- [Payment Methods Coverage](https://docs.dlocal.com/docs/payment-method)
- [Webhook Configuration](https://docs.dlocal.com/docs/receive-notifications)

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## ⚠️ Disclaimer

This is a sample implementation for educational purposes. For production use:
- Implement proper database storage
- Add comprehensive error handling
- Use proper logging systems
- Implement rate limiting
- Add comprehensive tests
- Follow security best practices 