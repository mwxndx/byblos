import { schedulePaymentProcessing } from '../cron/paymentCron.js';
import { schedulePayoutReconciliation } from '../cron/payoutCleanup.js';
import { scheduleReferralRewards } from '../cron/referralCron.js';
import { scheduleSettlementPromotion } from '../cron/settlementCron.js';
import { scheduleOrderDeadlineChecks } from '../cron/orderDeadlineCron.js';
import logger from '../../shared/utils/logger.js';

async function startCronJob(label, startFn) {
    try {
        await startFn();
        logger.info(`✅ ${label} started`);
    } catch (err) {
        logger.error(`❌ Failed to start ${label}:`, err.message);
    }
}

export default async () => {
    const jobs = [
        {
            enabled: process.env.ENABLE_PAYMENT_CRON !== 'false',
            label: 'Payment processing cron',
            start: () => schedulePaymentProcessing({ schedule: '1-56/5 * * * *', hoursAgo: 24, limit: 50 }),
        },
        {
            enabled: true,
            label: 'Reconciliation Engine',
            start: async () => {
                const ReconciliationEngine = (await import('../cron/reconciliationEngine.js')).default;
                await ReconciliationEngine.start();
            },
        },
        {
            enabled: true,
            label: 'Fulfillment Worker',
            start: async () => {
                const FulfillmentWorker = (await import('../cron/fulfillmentWorker.js')).default;
                await FulfillmentWorker.start();
            },
        },
        {
            enabled: process.env.ENABLE_PAYOUT_RECONCILIATION !== 'false',
            label: 'Payout reconciliation cron',
            start: () => schedulePayoutReconciliation(),
        },
        {
            enabled: process.env.ENABLE_SETTLEMENT_PROMOTION_CRON !== 'false',
            label: 'Settlement promotion cron',
            start: () => scheduleSettlementPromotion(),
        },
        {
            enabled: process.env.ENABLE_ORDER_DEADLINE_CRON !== 'false',
            label: 'Order deadline cron',
            start: () => scheduleOrderDeadlineChecks(),
        },
        {
            enabled: process.env.ENABLE_CLEANUP_CRON !== 'false',
            label: 'Cleanup cron',
            start: async () => {
                const { scheduleCleanupJobs } = await import('../cron/cleanupCron.js');
                scheduleCleanupJobs();
            },
        },
        {
            enabled: process.env.ENABLE_REFERRAL_CRON === 'true',
            label: 'Referral rewards cron',
            start: () => scheduleReferralRewards(),
        },
        {
            enabled: process.env.ENABLE_LEDGER_AUDIT_CRON !== 'false',
            label: 'Cryptographic ledger audit & anchoring cron',
            start: async () => {
                const { scheduleLedgerAudit } = await import('../cron/ledgerAuditCron.js');
                scheduleLedgerAudit();
            },
        },
    ];

    for (const job of jobs) {
        if (job.enabled) {
            await startCronJob(job.label, job.start);
        }
    }
};
