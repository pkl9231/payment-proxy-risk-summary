#!/usr/bin/env node

/**
 * PayPal Payment Test Script
 * Tests the PayPal payment flow in the payment proxy
 */

const fetch = require('node-fetch');

const BASE_URL = process.env.API_URL || 'http://localhost:4000';

async function testPayPalPayment() {
  console.log('🧪 Testing PayPal Payment Flow...\n');

  const paypalPayment = {
    amount: 2500,
    currency: "USD",
    source: "wallet",
    email: "customer@example.com",
    customerId: "cust_paypal_001",
    description: "PayPal payment for subscription",
    metadata: {
      orderId: "order_paypal_789",
      paymentMethod: "paypal",
      subscriptionId: "sub_123"
    }
  };

  try {
    console.log('📤 Sending PayPal payment request...');
    console.log('Request payload:', JSON.stringify(paypalPayment, null, 2));
    
    const response = await fetch(`${BASE_URL}/charge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': `paypal-test-${Date.now()}`
      },
      body: JSON.stringify(paypalPayment)
    });

    const result = await response.json();
    
    console.log('\n📥 Response:');
    console.log('Status:', response.status);
    console.log('Response:', JSON.stringify(result, null, 2));
    
    if (response.ok) {
      console.log('\n✅ PayPal payment test completed successfully!');
      console.log('Provider used:', result.transaction?.provider);
      console.log('Transaction ID:', result.transaction?.id);
      console.log('Risk Score:', result.transaction?.riskScore);
      console.log('LLM Action:', result.transaction?.llmAction);
    } else {
      console.log('\n❌ PayPal payment test failed!');
    }

  } catch (error) {
    console.error('❌ Error testing PayPal payment:', error.message);
  }
}

async function testMultiplePayPalPayments() {
  console.log('🧪 Testing Multiple PayPal Payments...\n');

  const payments = [
    {
      amount: 1000,
      description: "Small PayPal payment",
      idempotencyKey: "paypal-small-001"
    },
    {
      amount: 5000,
      description: "Medium PayPal payment", 
      idempotencyKey: "paypal-medium-001"
    },
    {
      amount: 10000,
      description: "Large PayPal payment",
      idempotencyKey: "paypal-large-001"
    }
  ];

  for (const payment of payments) {
    console.log(`\n📤 Testing ${payment.description}...`);
    
    const paypalPayment = {
      amount: payment.amount,
      currency: "USD",
      source: "wallet",
      email: "customer@example.com",
      customerId: `cust_paypal_${payment.amount}`,
      description: payment.description,
      metadata: {
        orderId: `order_paypal_${payment.amount}`,
        paymentMethod: "paypal"
      }
    };

    try {
      const response = await fetch(`${BASE_URL}/charge`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': payment.idempotencyKey
        },
        body: JSON.stringify(paypalPayment)
      });

      const result = await response.json();
      
      console.log(`Amount: $${payment.amount}`);
      console.log(`Status: ${result.status}`);
      console.log(`Provider: ${result.transaction?.provider}`);
      console.log(`Risk Score: ${result.transaction?.riskScore}`);
      console.log(`LLM Action: ${result.transaction?.llmAction}`);
      
    } catch (error) {
      console.error(`❌ Error with ${payment.description}:`, error.message);
    }
  }
}

// Run tests
async function runTests() {
  console.log('🚀 Starting PayPal Payment Tests\n');
  
  await testPayPalPayment();
  console.log('\n' + '='.repeat(50) + '\n');
  await testMultiplePayPalPayments();
  
  console.log('\n🎉 All PayPal tests completed!');
}

runTests().catch(console.error);
