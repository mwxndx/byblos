import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOrderInput } from '../src/domains/orders/utils/order.utils.js';
import paymentController from '../src/domains/payments/payments/payment.controller.js';
import Buyer from '../src/domains/commerce/buyers/buyer.model.js';

test('normalizeOrderInput throws a 400 AppError when guest order has no email and no registered buyer matches phone', async () => {
  const originalFindByPhone = Buyer.findByPhone;
  Buyer.findByPhone = async () => null;
  try {
    const req = {
      user: null,
      headers: { 'idempotency-key': 'checkout:54:test-token' },
      body: {
        phone: '254712345678',
        mobilePayment: '254712345678',
        email: '',
        productId: 54,
        quantity: 1,
        items: [{ productId: 54, quantity: 1 }],
      },
    };

    await assert.rejects(
      () => normalizeOrderInput(req),
      (err) => {
        assert.equal(err.message, 'Guest orders require a valid contact email address.');
        assert.equal(err.statusCode, 400);
        return true;
      }
    );
  } finally {
    Buyer.findByPhone = originalFindByPhone;
  }
});

test('normalizeOrderInput resolves registered buyer email server-side when omitted while keeping buyer.id null', async () => {
  const originalFindByPhone = Buyer.findByPhone;
  Buyer.findByPhone = async () => ({
    id: 99,
    email: 'registered@example.com',
    full_name: 'Registered Buyer',
    city: 'Nairobi',
    location: 'Kilimani',
  });

  try {
    const req = {
      user: null,
      headers: { 'idempotency-key': 'checkout:54:test-token' },
      body: {
        phone: '+254712345678',
        mobilePayment: '+254712345678',
        productId: 54,
        quantity: 1,
        items: [{ productId: 54, quantity: 1 }],
      },
    };

    const normalized = await normalizeOrderInput(req);
    assert.equal(normalized.buyer.id, null);
    assert.equal(normalized.buyer.email, 'registered@example.com');
    assert.equal(normalized.buyer.name, 'Registered Buyer');
    assert.equal(normalized.buyer.city, 'Nairobi');
    assert.equal(normalized.buyer.location, 'Kilimani');
  } finally {
    Buyer.findByPhone = originalFindByPhone;
  }
});

test('initiateProductPayment returns HTTP 400 (not 500) when guest email is missing and phone is unregistered', async () => {
  const originalFindByPhone = Buyer.findByPhone;
  Buyer.findByPhone = async () => null;
  try {
    const req = {
      user: null,
      headers: { 'idempotency-key': 'checkout:54:test-token' },
      body: {
        phone: '254712345678',
        mobilePayment: '254712345678',
        email: '',
        productId: 54,
        quantity: 1,
        items: [{ productId: 54, quantity: 1 }],
      },
    };

    let statusCode = null;
    let jsonBody = null;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        jsonBody = payload;
        return this;
      },
    };

    await paymentController.initiateProductPayment(req, res);

    assert.equal(statusCode, 400);
    assert.equal(jsonBody?.status, 'error');
    assert.equal(jsonBody?.message, 'Guest orders require a valid contact email address.');
  } finally {
    Buyer.findByPhone = originalFindByPhone;
  }
});
