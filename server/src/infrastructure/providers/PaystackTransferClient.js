import crypto from 'node:crypto';
import logger from '../../shared/utils/logger.js';
import {
    normalizePaystackTransferPayload,
    normalizePaystackTransferStatus
} from '../../shared/utils/paystackTransferNormalizer.js';
import { executeWithRetry } from '../../shared/utils/retryUtils.js';
import {
    createPaystackHttpClient,
    getPaystackAuthHeader,
    toPaystackSubunit,
    fromPaystackSubunit
} from './paystackHttpBase.js';

class PaystackTransferClient {
    constructor() {
        this.baseUrl = process.env.PAYSTACK_BASE_URL || 'https://api.paystack.co';
        this.secretKey = process.env.PAYSTACK_SECRET_KEY;
        this.client = createPaystackHttpClient(this.baseUrl);
    }

    getAuthHeader() {
        return getPaystackAuthHeader(this.secretKey);
    }

    normalizePhoneForTransfer(phone) {
        if (!phone) throw new Error('Phone number is required for transfer');
        let digits = phone.toString().replace(/\D/g, '');
        if (digits.startsWith('254') && digits.length === 12) {
            digits = `0${digits.slice(3)}`;
        } else if (digits.startsWith('0') && digits.length === 10) {
            // already in the local format Paystack expects for Kenya mobile money recipients
        } else if (digits.length === 9 && /^[17]/.test(digits)) {
            digits = `0${digits}`;
        } else {
            throw new Error(`Invalid Kenyan phone number for transfer: "${phone}".`);
        }

        if (!/^0[17]\d{8}$/.test(digits)) {
            throw new Error(`Invalid Kenyan phone number for transfer: "${phone}".`);
        }

        return digits;
    }

    async createTransferRecipient({ name, phoneNumber, currency = 'KES' }) {
        const normalizedCurrency = String(currency || 'KES').toUpperCase();
        if (normalizedCurrency !== 'KES') {
            throw new Error('Only KES M-Pesa wallet transfer recipients are supported in v1');
        }

        const accountNumber = this.normalizePhoneForTransfer(phoneNumber);
        const payload = {
            type: 'mobile_money',
            name: name || accountNumber,
            account_number: accountNumber,
            bank_code: 'MPESA',
            currency: normalizedCurrency
        };

        const response = await executeWithRetry(() => this.client.post('/transferrecipient', payload, {
            headers: { Authorization: this.getAuthHeader() }
        }), { maxRetries: 3, baseDelayMs: 300 });

        const data = response.data?.data || response.data || {};
        const recipientCode = data.recipient_code || data.recipientCode;
        if (!recipientCode) {
            throw new Error(response.data?.message || 'Paystack did not return a transfer recipient code');
        }
        return { ...data, recipient_code: recipientCode };
    }

    async initiateTransfer({ amount, phoneNumber, name, narration, reference, currency = 'KES' }) {
        const validatedAmount = Number.parseFloat(amount);
        if (!Number.isFinite(validatedAmount) || validatedAmount <= 0) {
            throw new Error('Invalid transfer amount');
        }

        const normalizedCurrency = String(currency || 'KES').toUpperCase();
        if (normalizedCurrency !== 'KES') {
            throw new Error('Only KES M-Pesa wallet transfers are supported in v1');
        }

        const recipient = await this.createTransferRecipient({ name, phoneNumber, currency: normalizedCurrency });
        const paystackAmount = this._toPaystackAmount(validatedAmount);
        const transferReference = this.normalizeTransferReference(reference);
        const payload = {
            source: 'balance',
            amount: paystackAmount,
            recipient: recipient.recipient_code,
            reason: narration || 'Byblos seller withdrawal',
            reference: transferReference,
            currency: normalizedCurrency
        };

        logger.info('[PAYSTACK-TRANSFER] Initiating transfer', {
            reference: transferReference,
            amount: validatedAmount,
            recipient: recipient.recipient_code
        });

        const response = await executeWithRetry(() => this.client.post('/transfer', payload, {
            headers: { Authorization: this.getAuthHeader() }
        }), { maxRetries: 2, baseDelayMs: 500 });

        return this.normalizePaystackTransferPayload(response.data, transferReference);
    }

    async verifyTransfer(reference) {
        if (!reference) throw new Error('Transfer reference is required');
        const response = await executeWithRetry(() => this.client.get(`/transfer/verify/${encodeURIComponent(reference)}`, {
            headers: { Authorization: this.getAuthHeader() }
        }), { maxRetries: 3, baseDelayMs: 300 });
        return this.normalizePaystackTransferPayload(response.data, reference);
    }

    async checkBalance() {
        const response = await executeWithRetry(() => this.client.get('/balance', {
            headers: { Authorization: this.getAuthHeader() }
        }), { maxRetries: 3, baseDelayMs: 300 });
        const balances = response.data?.data || [];
        const kes = Array.isArray(balances)
            ? balances.find(row => String(row.currency || '').toUpperCase() === 'KES') || balances[0] || {}
            : balances;
        return {
            currency: kes.currency || 'KES',
            available_balance: this._fromPaystackAmount(kes.balance || 0),
            ledger_balance: this._fromPaystackAmount(kes.ledger_balance ?? kes.balance ?? 0),
            raw_response: response.data
        };
    }

    normalizePaystackTransferPayload(rawPayload = {}, explicitReference = null) {
        return normalizePaystackTransferPayload(rawPayload, explicitReference);
    }

    normalizeTransferPayload(rawPayload = {}, explicitReference = null) {
        return this.normalizePaystackTransferPayload(rawPayload, explicitReference);
    }

    normalizeTransferReference(reference) {
        const raw = String(reference || `byblos-transfer-${crypto.randomUUID()}`).trim();
        let normalized = raw
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, '-')
            .replace(/-+/g, '-');

        let start = 0;
        let end = normalized.length;
        while (start < end && (normalized.charCodeAt(start) === 45 || normalized.charCodeAt(start) === 95)) start++;
        while (end > start && (normalized.charCodeAt(end - 1) === 45 || normalized.charCodeAt(end - 1) === 95)) end--;
        normalized = normalized.slice(start, end);

        if (normalized.length >= 16 && normalized.length <= 50) {
            return normalized;
        }

        const suffix = crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
        const base = normalized || 'byblos-transfer';
        const maxBaseLength = 50 - suffix.length - 1;
        let cleanBase = base.slice(0, maxBaseLength);
        let cleanEnd = cleanBase.length;
        while (cleanEnd > 0 && (cleanBase.charCodeAt(cleanEnd - 1) === 45 || cleanBase.charCodeAt(cleanEnd - 1) === 95)) cleanEnd--;
        cleanBase = cleanBase.slice(0, cleanEnd);
        normalized = `${cleanBase}-${suffix}`;

        if (normalized.length < 16) {
            return `byblos-transfer-${suffix}`.slice(0, 50);
        }

        return normalized;
    }

    _toPaystackAmount(amount) {
        return toPaystackSubunit(amount, 'Paystack transfer amount');
    }

    _fromPaystackAmount(amountSubunit) {
        return fromPaystackSubunit(amountSubunit);
    }

    _normalizeTransferStatus(status) {
        return normalizePaystackTransferStatus({ status });
    }
}

export default PaystackTransferClient;
