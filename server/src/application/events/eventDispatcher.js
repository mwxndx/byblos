import logger from '../../shared/utils/logger.js';
import { CriticalEvents } from './eventTypes.js';
import EventOutboxRepository from './outboxRepository.js';

class EventDispatcher {
    constructor(listenerResolver, criticalEvents = CriticalEvents) {
        this.listenerResolver = listenerResolver;
        this.criticalEvents = criticalEvents;
    }

    listeners(event) {
        return this.listenerResolver(event);
    }

    async processClaimedEvent(event, eventId, payload, listeners = this.listeners(event), extraArgs = []) {
        const claim = await EventOutboxRepository.claimEvent(event, eventId, payload);
        if (!claim.claimed) {
            return { claimed: false, claim };
        }
        const claimAttempts = 1;

        listeners = Array.isArray(listeners) ? listeners : this.listeners(event);
        if (this.criticalEvents.has(event) && listeners.length === 0) {
            const error = new Error(`Critical event ${event} has no registered listeners`);
            error.retryable = true;
            await this.markOutboxFailed(eventId, error, claimAttempts);
            return { claimed: true, completed: false, failed: true, error };
        }

        const errors = await this.dispatchEvent(event, payload, listeners, extraArgs);
        if (errors.length === 0) {
            await this.markOutboxCompleted(eventId, claimAttempts);
            return { claimed: true, completed: true, failed: false };
        }

        await this.markOutboxFailed(eventId, errors[0], claimAttempts);
        return { claimed: true, completed: false, failed: true, error: errors[0] };
    }

    async dispatchOutboxEvent(eventId) {
        let row = null;
        try {
            row = await EventOutboxRepository.claimOutboxEvent(eventId);
        } catch (err) {
            logger.error('[EventDispatcher] Failed to claim outbox event:', { eventId, error: err?.message });
            return { completed: 0, failed: 1 };
        }

        if (!row) return { completed: 0, failed: 0, skipped: true };

        const listeners = this.listeners(row.event_name);
        const payload = {
            ...(row.payload || {}),
            eventId: row.event_id
        };
        if (this.criticalEvents.has(row.event_name) && listeners.length === 0) {
            await this.markOutboxFailed(row.event_id, new Error(`Critical event ${row.event_name} has no registered listeners`), row.attempts);
            return { completed: 0, failed: 1 };
        }

        const errors = await this.dispatchEvent(row.event_name, payload, listeners);
        if (errors.length === 0) {
            await this.markOutboxCompleted(row.event_id, row.attempts);
            return { completed: 1, failed: 0 };
        }

        await this.markOutboxFailed(row.event_id, errors[0], row.attempts);
        return { completed: 0, failed: 1 };
    }

    async dispatchEvent(event, payload, listeners = this.listeners(event), extraArgs = []) {
        const errors = [];
        const results = await Promise.allSettled(
            listeners.map(async listener => listener(payload, ...extraArgs))
        );
        results.forEach((res) => {
            if (res.status === 'rejected') {
                errors.push(res.reason);
                logger.error('[EventBus] Listener failed', {
                    event,
                    eventId: payload?.eventId,
                    error: res.reason?.message,
                    stack: res.reason?.stack
                });
            }
        });
        return errors;
    }

    async verifyRequiredListeners() {
        const missing = Array.from(this.criticalEvents).filter(event => this.listeners(event).length === 0);
        if (missing.length) {
            logger.error('[EventBus] Required critical listeners are missing', { missing });
            throw new Error(`Missing critical event listeners: ${missing.join(', ')}`);
        }
        logger.info('[EventBus] Required critical listeners registered', { events: Array.from(this.criticalEvents) });
    }

    async markOutboxCompleted(eventId, claimAttempts = null) {
        return EventOutboxRepository.markCompleted(eventId, claimAttempts);
    }

    async markOutboxFailed(eventId, error, claimAttempts = null) {
        return EventOutboxRepository.markFailed(eventId, error, this.classifyDeliveryError(error), claimAttempts);
    }

    classifyDeliveryError(error) {
        if (error?.retryable === false) {
            return { retryable: false, errorType: error.errorType || 'permanent' };
        }

        const status = Number.parseInt(error?.statusCode || error?.status || error?.response?.status, 10);
        const message = String(error?.message || '').toLowerCase();
        const permanentMessage = /invalid|not registered|bad request|recipient|number/i.test(message);
        if ([400, 404, 410, 422].includes(status) || permanentMessage) {
            return { retryable: false, errorType: 'permanent_delivery_failure' };
        }

        return { retryable: true, errorType: 'transient_delivery_failure' };
    }

    async dispatchOutboxRow(row) {
        if (!row) return { completed: 0, failed: 0 };

        const listeners = this.listeners(row.event_name);
        const payload = {
            ...(row.payload || {}),
            eventId: row.event_id
        };
        if (this.criticalEvents.has(row.event_name) && listeners.length === 0) {
            await this.markOutboxFailed(row.event_id, new Error(`Critical event ${row.event_name} has no registered listeners`), row.attempts);
            return { completed: 0, failed: 1 };
        }

        const errors = await this.dispatchEvent(row.event_name, payload, listeners);
        if (errors.length === 0) {
            await this.markOutboxCompleted(row.event_id, row.attempts);
            return { completed: 1, failed: 0 };
        }

        await this.markOutboxFailed(row.event_id, errors[0], row.attempts);
        return { completed: 0, failed: 1 };
    }

    async replayPendingOutbox(limit = 50) {
        let rows = [];
        try {
            rows = await EventOutboxRepository.claimReplayBatch(limit);
        } catch (err) {
            logger.error('[EventDispatcher] Failed to claim replay batch:', { limit, error: err?.message });
            return { claimed: 0, completed: 0, failed: 0 };
        }

        let completed = 0;
        let failed = 0;
        const results = await Promise.all(rows.map(row => this.dispatchOutboxRow(row)));
        for (const res of results) {
            completed += res.completed;
            failed += res.failed;
        }

        if (rows.length > 0) {
            logger.info('[EventBus] Replayed pending outbox events', {
                claimed: rows.length,
                completed,
                failed
            });
        }
        return { claimed: rows.length, completed, failed };
    }
}

export default EventDispatcher;
