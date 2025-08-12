#!/usr/bin/env node

/**
 * MongoDB Setup Script
 * This script helps set up MongoDB for the payment proxy application
 */

const { MongoClient } = require('mongodb');

const MONGODB_URI = process.env.DATABASE_URL || 'mongodb://localhost:27017/payment-proxy';

async function setupMongoDB() {
  console.log('🔧 Setting up MongoDB for Payment Proxy...\n');

  try {
    // Connect to MongoDB
    console.log('📡 Connecting to MongoDB...');
    const client = new MongoClient(MONGODB_URI);
    await client.connect();
    console.log('✅ Connected to MongoDB successfully!\n');

    const db = client.db();
    
    // Create collections
    console.log('📁 Creating collections...');
    await db.createCollection('transactions');
    console.log('✅ Created transactions collection');

    // Create indexes for better performance
    console.log('📊 Creating indexes...');
    const transactionsCollection = db.collection('transactions');
    
    await transactionsCollection.createIndex({ id: 1 }, { unique: true });
    await transactionsCollection.createIndex({ clientTxId: 1 });
    await transactionsCollection.createIndex({ email: 1 });
    await transactionsCollection.createIndex({ customerId: 1 });
    await transactionsCollection.createIndex({ status: 1 });
    await transactionsCollection.createIndex({ riskLevel: 1 });
    await transactionsCollection.createIndex({ provider: 1 });
    await transactionsCollection.createIndex({ createdAt: -1 });
    await transactionsCollection.createIndex({ 'auditLog.timestamp': -1 });
    
    console.log('✅ Created all indexes\n');

    // Insert sample data (optional)
    const insertSample = process.argv.includes('--sample-data');
    if (insertSample) {
      console.log('📝 Inserting sample data...');
      const sampleTransaction = {
        id: 'sample-tx-001',
        clientTxId: 'client-001',
        amount: 1000,
        currency: 'USD',
        source: 'card',
        email: 'sample@example.com',
        customerId: 'cust-001',
        description: 'Sample transaction',
        riskScore: 0.1,
        riskLevel: 'low',
        riskReasons: [],
        riskRecommendations: [],
        llmAction: 'proceed',
        llmConfidence: 0.9,
        additionalChecks: [],
        status: 'processed',
        provider: 'stripe',
        providerTxId: 'stripe_tx_sample',
        createdAt: new Date().toISOString(),
        retryCount: 0,
        auditLog: [
          {
            timestamp: new Date().toISOString(),
            action: 'transaction_created',
            details: 'Sample transaction created'
          }
        ]
      };

      await transactionsCollection.insertOne(sampleTransaction);
      console.log('✅ Inserted sample transaction\n');
    }

    console.log('🎉 MongoDB setup completed successfully!');
    console.log('\n📋 Next steps:');
    console.log('1. Start your application: npm run dev');
    console.log('2. Test the API endpoints');
    console.log('3. Check health endpoint: GET /health');
    console.log('4. View statistics: GET /stats');

  } catch (error) {
    console.error('❌ Error setting up MongoDB:', error.message);
    console.log('\n💡 Troubleshooting:');
    console.log('1. Make sure MongoDB is running');
    console.log('2. Check your DATABASE_URL environment variable');
    console.log('3. For local MongoDB: mongod');
    console.log('4. For MongoDB Atlas: Check your connection string');
    process.exit(1);
  } finally {
    await client.close();
  }
}

// Run setup
setupMongoDB();
