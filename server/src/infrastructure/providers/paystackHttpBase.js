import axios from 'axios';
import https from 'node:https';

/**
 * Create a hardened Axios HTTP client for Paystack API requests.
 * @param {string} baseUrl
 * @param {import('https').AgentOptions} [agentOptions]
 * @returns {import('axios').AxiosInstance}
 */
export function createPaystackHttpClient(baseUrl, agentOptions = {}) {
  const httpsAgent = new https.Agent({
    keepAlive: true,
    rejectUnauthorized: true,
    ...agentOptions,
  });

  return axios.create({
    baseURL: baseUrl,
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Byblos/1.1 (Axios)',
    },
    timeout: 30000,
    httpsAgent,
  });
}

/**
 * Build the Bearer Authorization header for Paystack requests, failing closed when missing.
 * @param {string | undefined} secretKey
 * @returns {string}
 */
export function getPaystackAuthHeader(secretKey) {
  if (!secretKey) {
    throw new Error('Paystack secret key not configured');
  }
  return `Bearer ${secretKey}`;
}

/**
 * Convert a decimal KES amount into Paystack integer subunits (kobo/cents).
 * @param {number | string} amount
 * @param {string} [label='Paystack amount']
 * @returns {number}
 */
export function toPaystackSubunit(amount, label = 'Paystack amount') {
  const parsed = Number.parseFloat(amount);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Invalid ${label}: ${amount}`);
  }
  return Math.round(parsed * 100);
}

/**
 * Convert a Paystack integer subunit amount back to decimal KES.
 * @param {number | string} amountSubunit
 * @returns {number}
 */
export function fromPaystackSubunit(amountSubunit) {
  const parsed = Number.parseFloat(amountSubunit);
  return Number.isFinite(parsed) ? Math.round(parsed) / 100 : parsed;
}

