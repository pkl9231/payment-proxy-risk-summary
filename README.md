# Mini Payment Gateway Proxy with LLM Risk Summary

A sophisticated payment gateway proxy that integrates AI-powered risk assessment using Large Language Models (LLMs) to analyze and score payment transactions in real-time.

## 🚀 Features

- **AI-Powered Risk Assessment**: Uses OpenAI GPT models to analyze transaction risk
- **Multi-Provider Support**: Routes payments to multiple payment providers (Stripe, PayPal, Square)
- **Comprehensive Risk Scoring**: Evaluates multiple risk factors including amount, email domains, IP patterns, and geographic location
- **Idempotency**: Prevents duplicate transactions with client-side transaction IDs
- **Audit Trail**: Complete transaction history with detailed audit logs
- **Real-time Monitoring**: Health checks and system statistics
- **MongoDB Integration**: Persistent data storage with MongoDB
- **TypeScript**: Full type safety and modern development experience

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Client App    │───▶│  Payment Proxy  │───▶│ Payment Provider│
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │   LLM Service   │
                       │  (OpenAI GPT)   │
                       └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │    MongoDB      │
                       │   Database      │
                       └─────────────────┘
```

## 📋 Prerequisites

- Node.js 18+ 
- npm or yarn
- MongoDB (local or cloud instance)
- OpenAI API key (optional, falls back to mock LLM)

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd payment-proxy-with-package
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up MongoDB**
   
   **Option A: Local MongoDB**
   ```bash
   # Install MongoDB locally
   # For Windows: Download from https://www.mongodb.com/try/download/community
   # For macOS: brew install mongodb-community
   # For Ubuntu: sudo apt install mongodb
   
   # Start MongoDB service
   mongod
   ```
   
   **Option B: MongoDB Atlas (Cloud)**
   - Create account at https://www.mongodb.com/atlas
   - Create a new cluster
   - Get your connection string

4. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Configure your `.env` file:
   ```env
   # Server
   PORT=4000
   
   # MongoDB
   DATABASE_URL=mongodb://localhost:27017/payment-proxy
   # Or for MongoDB Atlas:
   # DATABASE_URL=mongodb+srv://username:password@cluster.mongodb.net/payment-proxy
   
   # OpenAI (optional)
   OPENAI_API_KEY=your_openai_api_key_here
   LLM_MODEL=gpt-4o-mini
   LLM_MAX_TOKENS=150
   
   # Risk thresholds
   AMOUNT_THRESHOLD=10000
   BLOCK_THRESHOLD=0.5
   CRITICAL_RISK_THRESHOLD=0.8
   
   # Rate limiting
   MAX_ATTEMPTS_PER_IP=10
   MAX_ATTEMPTS_PER_EMAIL=5
   RATE_LIMIT_WINDOW_MS=3600000
   
   # Retry configuration
   MAX_RETRIES=3
   RETRY_DELAY_MS=1000
   ```

5. **Set up MongoDB database (optional)**
   ```bash
   # Basic setup
   npm run setup-db
   
   # Setup with sample data
   npm run setup-db:sample
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```

## 🚀 Usage

### Testing Different Payment Providers

The system automatically routes payments to different providers based on configuration. Here are examples for testing each provider:

**Stripe Payment (Default):**
```bash
curl -X POST http://localhost:4000/charge \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: stripe-tx-001" \
  -d '{
    "amount": 1000,
    "currency": "USD",
    "source": "card",
    "email": "customer@example.com",
    "customerId": "cust_stripe_001",
    "description": "Stripe payment test",
    "metadata": {
      "orderId": "order_stripe_001",
      "paymentMethod": "stripe"
    }
  }'
```

**PayPal Payment:**
```bash
curl -X POST http://localhost:4000/charge \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: paypal-tx-001" \
  -d '{
    "amount": 2500,
    "currency": "USD",
    "source": "wallet",
    "email": "customer@example.com",
    "customerId": "cust_paypal_001",
    "description": "PayPal payment for subscription",
    "metadata": {
      "orderId": "order_paypal_789",
      "paymentMethod": "paypal",
      "subscriptionId": "sub_123"
    }
  }'
```

**Bank Transfer:**
```bash
curl -X POST http://localhost:4000/charge \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: bank-tx-001" \
  -d '{
    "amount": 5000,
    "currency": "USD",
    "source": "bank",
    "email": "customer@example.com",
    "customerId": "cust_bank_001",
    "description": "Bank transfer payment",
    "metadata": {
      "orderId": "order_bank_001",
      "paymentMethod": "bank_transfer"
    }
  }'
```

### Process a Payment

**Basic Payment (Card):**
```bash
curl -X POST http://localhost:4000/charge \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: unique-transaction-id" \
  -d '{
    "amount": 1000,
    "currency": "USD",
    "source": "card",
    "email": "customer@example.com",
    "customerId": "cust_123",
    "description": "Payment for services",
    "metadata": {
      "orderId": "order_456"
    }
  }'
```

**PayPal Payment:**
```bash
curl -X POST http://localhost:4000/charge \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: paypal-tx-001" \
  -d '{
    "amount": 2500,
    "currency": "USD",
    "source": "wallet",
    "email": "customer@example.com",
    "customerId": "cust_paypal_001",
    "description": "PayPal payment for subscription",
    "metadata": {
      "orderId": "order_paypal_789",
      "paymentMethod": "paypal",
      "subscriptionId": "sub_123"
    }
  }'
```

**High-Value Payment (Testing Risk Assessment):**
```bash
curl -X POST http://localhost:4000/charge \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: high-value-tx-001" \
  -d '{
    "amount": 15000,
    "currency": "USD",
    "source": "card",
    "email": "customer@example.com",
    "customerId": "cust_high_value",
    "description": "High-value transaction",
    "metadata": {
      "orderId": "order_high_value_001",
      "category": "luxury_goods"
    }
  }'
```

### Response Example

```json
{
  "status": "processed",
  "transaction": {
    "id": "uuid-here",
    "amount": 1000,
    "currency": "USD",
    "source": "card",
    "riskScore": 0.15,
    "riskLevel": "low",
    "riskSummary": "Low risk transaction with standard parameters",
    "llmAction": "proceed",
    "llmConfidence": 0.85,
    "status": "processed",
    "provider": "stripe",
    "providerTxId": "stripe_tx_123456",
    "createdAt": "2024-01-01T12:00:00.000Z",
    "auditLog": [...]
  },
  "message": "Payment processed successfully"
}
```

## 📚 API Reference

### Endpoints

#### POST `/charge`
Process a new payment transaction.

**Request Body:**
```json
{
  "amount": number,           // Required: Payment amount
  "currency": string,         // Required: 3-letter currency code
  "source": string,           // Required: "card" | "bank" | "wallet" | "crypto" | "other"
  "email": string,            // Optional: Customer email
  "customerId": string,       // Optional: Customer identifier
  "description": string,      // Optional: Transaction description
  "metadata": object,         // Optional: Additional data
  "clientTxId": string        // Optional: Client transaction ID for idempotency
}
```

**Headers:**
- `Idempotency-Key`: Unique identifier to prevent duplicate transactions

#### GET `/charge/:id`
Get transaction details by ID.

**Example:**
```bash
curl -X GET http://localhost:4000/charge/4f9db6e5-38c1-4fbc-b791-f4699334d2cb
```

**Response:**
```json
{
  "transaction": {
    "id": "4f9db6e5-38c1-4fbc-b791-f4699334d2cb",
    "amount": 1000,
    "currency": "USD",
    "source": "card",
    "riskScore": 0.15,
    "riskLevel": "low",
    "status": "processed",
    "provider": "stripe",
    "providerTxId": "stripe_tx_123456",
    "createdAt": "2024-01-01T12:00:00.000Z",
    "auditLog": [...]
  }
}
```

#### GET `/charge`
Get transactions with optional filters.

**Query Parameters:**
- `status`: Filter by transaction status
- `customerId`: Filter by customer ID
- `startDate`: Filter by start date (ISO string)
- `endDate`: Filter by end date (ISO string)
- `limit`: Number of results (default: 50, max: 100)
- `offset`: Pagination offset (default: 0)

**Examples:**

Get all transactions:
```bash
curl -X GET http://localhost:4000/charge
```

Get transactions by status:
```bash
curl -X GET "http://localhost:4000/charge?status=processed"
```

Get transactions by customer:
```bash
curl -X GET "http://localhost:4000/charge?customerId=cust_123"
```

Get transactions with pagination:
```bash
curl -X GET "http://localhost:4000/charge?limit=10&offset=0"
```

Get transactions by date range:
```bash
curl -X GET "http://localhost:4000/charge?startDate=2024-01-01T00:00:00.000Z&endDate=2024-01-31T23:59:59.999Z"
```

**Response:**
```json
{
  "transactions": [
    {
      "id": "4f9db6e5-38c1-4fbc-b791-f4699334d2cb",
      "amount": 1000,
      "currency": "USD",
      "source": "card",
      "status": "processed",
      "createdAt": "2024-01-01T12:00:00.000Z"
    }
  ],
  "pagination": {
    "total": 1,
    "limit": 50,
    "offset": 0,
    "hasMore": false
  }
}
```

#### GET `/charge/stats/providers`
Get payment provider statistics.

**Example:**
```bash
curl -X GET http://localhost:4000/charge/stats/providers
```

**Response:**
```json
{
  "providers": ["stripe", "paypal"],
  "statistics": {
    "stripe": {
      "success": 45,
      "total": 50,
      "successRate": 0.9
    },
    "paypal": {
      "success": 38,
      "total": 40,
      "successRate": 0.95
    }
  },
  "summary": {
    "totalTransactions": 90,
    "overallSuccessRate": 0.9222222222222223
  }
}
```

#### GET `/health`
Health check endpoint.

**Example:**
```bash
curl -X GET http://localhost:4000/health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "uptime": 3600.5,
  "memory": {
    "rss": "54.2 MB",
    "heapTotal": "13.1 MB",
    "heapUsed": "11.1 MB",
    "external": "3.7 MB",
    "arrayBuffers": "77.9 KB",
    "raw": {
      "rss": 56840192,
      "heapTotal": 13701120,
      "heapUsed": 11608392,
      "external": 3902254,
      "arrayBuffers": 79757
    }
  },
  "database": {
    "status": "connected"
  },
  "version": "1.0.0"
}
```

#### GET `/stats`
System and transaction statistics.

**Example:**
```bash
curl -X GET http://localhost:4000/stats
```

**Response:**
```json
{
  "system": {
    "uptime": 3600.5,
    "memory": {
      "rss": "54.2 MB",
      "heapTotal": "13.1 MB",
      "heapUsed": "11.1 MB",
      "external": "3.7 MB",
      "arrayBuffers": "77.9 KB",
      "raw": {
        "rss": 56840192,
        "heapTotal": 13701120,
        "heapUsed": 11608392,
        "external": 3902254,
        "arrayBuffers": 79757
      }
    },
    "nodeVersion": "v18.17.0"
  },
  "transactions": {
    "total": 100,
    "byStatus": {
      "processed": 85,
      "failed": 10,
      "blocked": 3,
      "review": 2
    },
    "byRiskLevel": {
      "low": 70,
      "medium": 20,
      "high": 8,
      "critical": 2
    },
    "byProvider": {
      "stripe": 60,
      "paypal": 40
    },
    "totalAmount": 50000,
    "averageAmount": 500
  }
}
```

## 🔒 Risk Assessment

The system evaluates transactions based on multiple risk factors:

### Risk Factors
- **Amount**: High-value transactions trigger additional scrutiny
- **Email Domain**: Suspicious or disposable email domains
- **IP Patterns**: Multiple attempts from same IP address
- **Geographic Location**: High-risk countries
- **Time Patterns**: Transactions during unusual hours
- **User Agent**: Suspicious browser patterns
- **Payment Source**: Card payments without email verification

### Risk Levels
- **Low (0-0.3)**: Proceed normally
- **Medium (0.3-0.6)**: Additional review recommended
- **High (0.6-0.8)**: Manual review required
- **Critical (0.8-1.0)**: Transaction blocked

### LLM Integration
The system uses OpenAI's GPT models to provide:
- Natural language risk summaries
- Actionable recommendations
- Confidence scores
- Additional verification steps

## 🤖 LLM Providers

You can choose between OpenAI and Google Gemini for risk summaries.

### Configure Provider

Add to your `.env`:
```env
# Choose provider: openai | gemini
LLM_PROVIDER=gemini

# OpenAI (if using OpenAI)
OPENAI_API_KEY=your_openai_key
LLM_MODEL=gpt-4o-mini
LLM_MAX_TOKENS=150

# Google Gemini (if using Gemini)
GEMINI_API_KEY=your_gemini_key
GEMINI_MODEL=gemini-1.5-flash
```

### How selection works
- If `LLM_PROVIDER=gemini` and `GEMINI_API_KEY` is set → uses Gemini
- Else if `LLM_PROVIDER=openai` and `OPENAI_API_KEY` is set → uses OpenAI
- Else tries the other provider if its API key exists
- Else falls back to a lightweight mock summary

### Example Response (Gemini)
```json
{
  "summary": "Low risk transaction with standard parameters.",
  "action": "proceed",
  "confidence": 0.84,
  "additionalChecks": ["Verify billing email", "Check IP reputation"]
}
```

## 🏗️ Project Structure

```
src/
├── app.ts                 # Express app configuration
├── server.ts             # Server entry point
├── config/
│   └── config.ts         # Configuration management
├── controllers/
│   └── charge.controller.ts  # Payment processing logic
├── middlewares/
│   ├── validate.middleware.ts    # Request validation
│   └── idempotency.middleware.ts # Idempotency handling
├── models/
│   └── transaction.model.ts      # Data models
├── routes/
│   └── charge.routes.ts          # API routes
├── services/
│   ├── llm.service.ts            # AI/LLM integration
│   ├── provider.service.ts       # Payment provider management
│   └── risk.service.ts           # Risk assessment logic
└── utils/
    └── store.ts                  # Data storage (in-memory)
```

## 🧪 Testing

### Unit Tests
Run the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

### Integration Tests

**Test PayPal Payments:**
```bash
npm run test:paypal
```

**Test with curl:**
```bash
# PayPal payment
curl -X POST http://localhost:4000/charge \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: paypal-test-001" \
  -d '{
    "amount": 2500,
    "currency": "USD",
    "source": "wallet",
    "email": "customer@example.com",
    "customerId": "cust_paypal_001",
    "description": "PayPal payment test",
    "metadata": {
      "orderId": "order_paypal_test",
      "paymentMethod": "paypal"
    }
  }'
```

## 🚀 Deployment

### Production Build

```bash
npm run build
npm start
```

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 4000
CMD ["node", "dist/server.js"]
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `4000` |
| `DATABASE_URL` | MongoDB connection string | `mongodb://localhost:27017/payment-proxy` |
| `OPENAI_API_KEY` | OpenAI API key | - |
| `LLM_MODEL` | OpenAI model to use | `gpt-4o-mini` |
| `AMOUNT_THRESHOLD` | High-value threshold | `10000` |
| `BLOCK_THRESHOLD` | Risk score to trigger review | `0.5` |
| `CRITICAL_RISK_THRESHOLD` | Risk score to block | `0.8` |

### Payment Providers

Configure providers in `src/config/config.ts`:

```typescript
PROVIDERS: {
  STRIPE: {
    name: "stripe",
    successRate: 0.95,
    processingTime: 150,
    enabled: true
  },
  PAYPAL: {
    name: "paypal", 
    successRate: 0.92,
    processingTime: 200,
    enabled: true
  }
}
```

## 🔍 Monitoring

### Health Checks
- `GET /health`: Basic health status
- `GET /stats`: System and transaction statistics

### Logging
The application logs:
- All API requests with timestamps
- Risk assessment results
- Payment processing outcomes
- Error details

### Metrics
Track key metrics:
- Transaction success/failure rates
- Risk score distributions
- Provider performance
- Processing times

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the ISC License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the test examples

## 🗄️ MongoDB Features

The application uses MongoDB for persistent data storage with the following features:

### Database Schema
- **Transactions Collection**: Stores all payment transactions with full audit trail
- **Indexes**: Optimized queries on `id`, `clientTxId`, `email`, `customerId`, `status`, `riskLevel`, `provider`
- **Audit Log**: Embedded audit entries for complete transaction history

### Data Persistence
- **Automatic Connection Management**: Handles MongoDB connection lifecycle
- **Graceful Shutdown**: Properly closes database connections on server shutdown
- **Error Handling**: Robust error handling for database operations
- **Connection Monitoring**: Health checks include database connection status

### Query Performance
- **Aggregation Pipelines**: Efficient statistics calculation using MongoDB aggregations
- **Pagination**: Server-side pagination for large datasets
- **Filtering**: Support for filtering by status, customer, date range, etc.
- **Sorting**: Automatic sorting by creation date (newest first)

## 🔮 Future Enhancements

- [x] Database integration (MongoDB) ✅
- [ ] Redis for caching and rate limiting
- [ ] Webhook support for real-time notifications
- [ ] Advanced fraud detection algorithms
- [ ] Multi-currency support
- [ ] Admin dashboard
- [ ] API rate limiting
- [ ] WebSocket support for real-time updates

### Currency-Aware Risk Thresholds

The risk engine evaluates transaction amounts in a single base currency so international payments are assessed fairly.

- Base currency is configurable via `RISK_BASE_CURRENCY` (default: `INR`).
- Amounts are converted to the base currency before comparing with `AMOUNT_THRESHOLD`.
- Default FX rates are built-in; you can override via `FX_RATES_JSON`.

Example:
- If `RISK_BASE_CURRENCY=INR` and `AMOUNT_THRESHOLD=12000`, then `1500 USD` (~₹124,500 at 1 USD = ₹83) exceeds the threshold and will trigger high-value risk logic.

#### Configure
```env
RISK_BASE_CURRENCY=INR
AMOUNT_THRESHOLD=12000
# Optional: override default FX rates (units per USD)
FX_RATES_JSON={"USD":1,"INR":83,"EUR":0.92,"GBP":0.78}
```

The `/charge` response `transaction.riskReasons` will include a message like:

"Amount 1500 USD (~124500 INR) exceeds threshold 12000 INR"