import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOrderInput } from '../src/domains/orders/utils/order.utils.js';
import paymentController from '../src/domains/payments/payments/payment.controller.js';

test('normalizeOrderInput throws a 400 AppError when guest order has no email', async () => {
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
});

test('initiateProductPayment returns HTTP 400 (not 500) when guest email is missing', async () => {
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
});
