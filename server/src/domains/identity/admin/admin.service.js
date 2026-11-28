import { pool } from '../../../infrastructure/database/database.js';
import logger from '../../../shared/utils/logger.js';
import { AppError } from '../../../shared/utils/errorHandler.js';
import * as withdrawalRequestRepository from '../../payments/withdrawals/withdrawalRequest.repository.js';
import * as sellerRepository from '../../commerce/sellers/seller.repository.js';
import payoutService from '../../payments/payouts/payout.service.js';
import { getWithdrawalReservedAmount } from '../../../shared/utils/withdrawalUtils.js';
import CacheService from '../../../shared/utils/cache.service.js';
import { buildSearchClause } from '../../../shared/utils/pagination.utils.js';
import { invalidateUserSessions } from '../../../shared/utils/sessionRevocation.js';
import {
  fetchDashboardStats,
  fetchAdminAnalytics
} from './adminAnalytics.repository.js';
import LedgerService from '../../finance/ledger/LedgerService.js';
import LedgerAuditService from '../../finance/ledger/LedgerAuditService.js';

class AdminService {
  async getDashboardStats() {
    const cacheKey = 'admin:dashboard:stats';
    const cachedStats = await CacheService.get(cacheKey);
    if (cachedStats) {
      return cachedStats;
    }

    const result = await fetchDashboardStats();
    await CacheService.set(cacheKey, result, 60);
    return result;
  }

  async getAnalytics() {
    return fetchAdminAnalytics();
  }

  async getAllSellers({ limit, offset, search } = {}) {
    const params = [];
    const searchClause = buildSearchClause(['full_name', 'shop_name', 'email'], search, params);

    let sql = `
            SELECT id, user_id, full_name as name, email, whatsapp_number as phone, status, city, location, created_at, shop_name, balance,
                   COUNT(*) OVER() AS total_count
            FROM sellers
            WHERE user_id IS NOT NULL
              AND (status IS NULL OR status != 'deleted')
        `;
    if (searchClause) sql += ` AND ${searchClause}`;

    params.push(limit, offset);
    sql += ` ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const { rows } = await pool.query(sql, params);
    return rows;
  }

  async getAllCreators({ limit, offset, search } = {}) {
    const params = [];
    const searchClause = buildSearchClause(
      ["CONCAT_WS(' ', c.first_name, c.last_name)", 'c.email'],
      search,
      params
    );

    let sql = `
      SELECT c.id,
             c.user_id,
             c.first_name,
             c.last_name,
             CONCAT_WS(' ', c.first_name, c.last_name) AS name,
             c.email,
             c.mpesa_number,
             c.whatsapp_number,
             c.balance,
             c.total_sales,
             c.total_earnings,
             c.total_referral_earnings,
             (c.total_earnings + c.total_referral_earnings) AS total_income,
             c.status,
             c.created_at,
             COUNT(DISTINCT CASE WHEN scl.status = 'active' THEN scl.id END) AS linked_shops,
             COALESCE(SUM(CASE WHEN scl.status = 'active' THEN scl.click_count ELSE 0 END), 0) AS link_clicks,
             COUNT(DISTINCT CASE WHEN sci.status = 'pending' THEN sci.id END) AS pending_requests,
             COUNT(*) OVER() AS total_count
      FROM creators c
      LEFT JOIN seller_creator_links scl ON scl.creator_id = c.id
      LEFT JOIN seller_creator_invites sci ON sci.accepted_creator_id = c.id
      WHERE c.user_id IS NOT NULL
        AND (c.status IS NULL OR c.status != 'deleted')
    `;
    if (searchClause) sql += ` AND ${searchClause}`;
    sql += ` GROUP BY c.id`;

    params.push(limit, offset);
    sql += ` ORDER BY c.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const { rows } = await pool.query(sql, params);
    return rows.map(row => ({
      ...row,
      balance: Number.parseFloat(row.balance || 0),
      total_sales: Number.parseInt(row.total_sales || 0, 10),
      total_earnings: Number.parseFloat(row.total_earnings || 0),
      total_referral_earnings: Number.parseFloat(row.total_referral_earnings || 0),
      total_income: Number.parseFloat(row.total_income || 0),
      linked_shops: Number.parseInt(row.linked_shops || 0, 10),
      link_clicks: Number.parseInt(row.link_clicks || 0, 10),
      pending_requests: Number.parseInt(row.pending_requests || 0, 10)
    }));
  }

  async deleteCreator(creatorId) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const creatorRes = await client.query(
        `SELECT id, user_id, email
         FROM creators
         WHERE id = $1
         FOR UPDATE`,
        [creatorId]
      );
      if (creatorRes.rows.length === 0) {
        const error = new Error('Creator not found');
        error.statusCode = 404;
        throw error;
      }

      const creator = creatorRes.rows[0];
      const userId = creator.user_id;
      const deletedEmail = `deleted-creator-${creatorId}@bybloshq.local`;

      await client.query(
        `UPDATE seller_creator_links
         SET status = 'deleted',
             updated_at = NOW()
         WHERE creator_id = $1
           AND status = 'active'`,
        [creatorId]
      );

      await client.query(
        `UPDATE seller_creator_invites
         SET status = 'creator_deleted',
             updated_at = NOW()
         WHERE accepted_creator_id = $1
           AND status IN ('pending', 'accepted')`,
        [creatorId]
      );

      await client.query(
         `UPDATE creators
         SET user_id = NULL,
             email = $2,
             mpesa_number = CONCAT('deleted-', $1::text),
             whatsapp_number = NULL,
             status = 'deleted',
             updated_at = NOW()
         WHERE id = $1`,
        [creatorId, deletedEmail]
      );

      if (userId) {
        await invalidateUserSessions(userId);
        const profileRes = await client.query(
          `SELECT
             EXISTS(SELECT 1 FROM sellers WHERE user_id = $1) AS has_seller,
             EXISTS(SELECT 1 FROM buyers WHERE user_id = $1) AS has_buyer`,
          [userId]
        );
        const { has_seller: hasSeller, has_buyer: hasBuyer } = profileRes.rows[0] || {};

        await client.query(
          `DELETE FROM user_roles
           WHERE user_id = $1
             AND role_id = (SELECT id FROM roles WHERE slug = 'creator')`,
          [userId]
        );

        if (!hasSeller && !hasBuyer) {
          await client.query('DELETE FROM users WHERE id = $1', [userId]);
        } else {
          const nextRole = hasSeller ? 'seller' : 'buyer';
          await client.query(
            `UPDATE users
             SET role = CASE WHEN role = 'creator' THEN $2 ELSE role END,
                 updated_at = NOW()
             WHERE id = $1`,
            [userId, nextRole]
          );
        }

        try {
          await CacheService.delete(`user:${userId}:cross-roles`);
        } catch (cacheError) {
          logger.warn('[ADMIN_DELETE_CREATOR] Failed to invalidate cross-role cache:', cacheError.message);
        }
      }

      await client.query('COMMIT');
      return { deletedCreatorId: Number(creatorId), preservedHistory: true };
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error(`Error deleting creator ${creatorId}:`, error);
      throw error;
    } finally {
      client.release();
    }
  }

  async getSellerById(id) {
    // Seller Info
    const sellerRes = await pool.query(
      `SELECT id, user_id, full_name, shop_name, slug, email, whatsapp_number,
              city, location, physical_address, latitude, longitude, bio,
              avatar_url, total_sales, net_revenue, balance,
              terms_accepted, status, created_at, updated_at
       FROM sellers 
       WHERE id = $1`,
      [id]
    );
    if (!sellerRes.rows[0]) return null;

    const seller = sellerRes.rows[0];

    // Metrics
    const metricsRes = await pool.query(`
            SELECT 
                COUNT(po.*) as total_orders,
                COALESCE(SUM(CASE WHEN p.id IS NOT NULL THEN po.total_amount ELSE 0 END), 0) as total_sales,
                COALESCE(SUM(CASE WHEN p.id IS NOT NULL THEN po.platform_fee_amount ELSE 0 END), 0) as total_commission,
                COALESCE(SUM(CASE WHEN p.id IS NOT NULL THEN po.seller_payout_amount ELSE 0 END), 0) as net_sales,
                COUNT(CASE WHEN po.status = 'PENDING' THEN 1 END) as pending_orders,
                COUNT(CASE WHEN po.status = 'COMPLETED' THEN 1 END) as completed_orders,
                COUNT(CASE WHEN po.status = 'CANCELLED' THEN 1 END) as cancelled_orders
            FROM product_orders po
            LEFT JOIN payouts p
              ON p.order_id = po.id
             AND p.status = 'completed'
            WHERE po.seller_id = $1
        `, [id]);

    const productCountRes = await pool.query('SELECT COUNT(*) as total FROM products WHERE seller_id = $1', [id]);

    // Wishlist Count (All products belonging to this seller)
    const wishlistCountRes = await pool.query(`
            SELECT COUNT(*) as total 
            FROM wishlists w
            JOIN products p ON w.product_id = p.id
            WHERE p.seller_id = $1
        `, [id]);

    const recentOrdersRes = await pool.query(`
            SELECT id, order_number, buyer_name, total_amount, status, payment_status, created_at
            FROM product_orders WHERE seller_id = $1 ORDER BY created_at DESC LIMIT 5
        `, [id]);

    const metrics = metricsRes.rows[0];

    return {
      ...seller,
      metrics: {
        totalOrders: Number.parseInt(metrics.total_orders, 10),
        totalSales: Number.parseFloat(metrics.total_sales),
        totalCommission: Number.parseFloat(metrics.total_commission),
        netSales: Number.parseFloat(metrics.net_sales),
        pendingOrders: Number.parseInt(metrics.pending_orders, 10),
        completedOrders: Number.parseInt(metrics.completed_orders, 10),
        cancelledOrders: Number.parseInt(metrics.cancelled_orders, 10),
        totalProducts: Number.parseInt(productCountRes.rows[0].total, 10),
        wishlistCount: Number.parseInt(wishlistCountRes.rows[0].total, 10)
      },
      recentOrders: recentOrdersRes.rows
    };
  }

  async updateSellerStatus(id, status) {
    const res = await pool.query(
      'UPDATE sellers SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    const updated = res.rows[0];
    if (updated?.user_id && (status === 'suspended' || status === 'inactive')) {
      await invalidateUserSessions(updated.user_id);
    }
    return updated;
  }

  async deleteUser(userId) {
    await invalidateUserSessions(userId);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Identify user role
      const userRes = await client.query('SELECT id, role, email FROM users WHERE id = $1 FOR UPDATE', [userId]);
      if (userRes.rows.length === 0) throw new Error('User not found');
      const user = userRes.rows[0];
      const deletedEmail = `deleted-user-${userId}@bybloshq.local`;

      if (user.role === 'seller') {
        const sellerRes = await client.query('SELECT id FROM sellers WHERE user_id = $1 FOR UPDATE', [userId]);
        if (sellerRes.rows.length > 0) {
          const sellerId = sellerRes.rows[0].id;

          await client.query(`
            UPDATE sellers
            SET user_id = NULL,
                status = 'deleted',
                is_active = FALSE,
                full_name = 'Deleted seller',
                email = $2,
                whatsapp_number = NULL,
                updated_at = NOW()
            WHERE id = $1
          `, [sellerId, deletedEmail]);

          await client.query(`
            UPDATE seller_creator_links
            SET status = 'deleted',
                updated_at = NOW()
            WHERE seller_id = $1
              AND status IN ('active', 'paused')
          `, [sellerId]);

          await client.query(`
            UPDATE seller_creator_invites
            SET status = 'seller_deleted',
                updated_at = NOW()
            WHERE seller_id = $1
              AND status = 'pending'
          `, [sellerId]);
        }
      }

      // Handle creator profile cleanup on user deletion
      const creatorRow = await client.query('SELECT id FROM creators WHERE user_id = $1 FOR UPDATE', [userId]);
      if (creatorRow.rows.length > 0) {
        const creatorId = creatorRow.rows[0].id;

        await client.query(`
          UPDATE seller_creator_links
          SET status = 'deleted',
              updated_at = NOW()
          WHERE creator_id = $1
            AND status IN ('active', 'paused')
        `, [creatorId]);

        await client.query(`
          UPDATE seller_creator_invites
          SET status = 'creator_deleted',
              updated_at = NOW()
          WHERE accepted_creator_id = $1
            AND status = 'pending'
        `, [creatorId]);

        await client.query(`
          UPDATE creators
          SET user_id = NULL,
              status = 'deleted',
              email = $2,
              mpesa_number = CONCAT('deleted-', $1::text),
              whatsapp_number = NULL,
              updated_at = NOW()
          WHERE id = $1
        `, [creatorId, deletedEmail]);
      }

      // --- Universal cleanup: runs for ALL roles (Sellers can be Buyers too) ---

      const buyerRow = await client.query('SELECT id FROM buyers WHERE user_id = $1 FOR UPDATE', [userId]);
      if (buyerRow.rows.length > 0) {
        const buyerId = buyerRow.rows[0].id;
        await client.query('DELETE FROM wishlists WHERE buyer_id = $1', [buyerId]);
        await client.query(`
          UPDATE buyers
          SET user_id = NULL,
              status = 'deleted',
              full_name = 'Deleted buyer',
              email = $2,
              mobile_payment = CONCAT('deleted-', $1::text),
              whatsapp_number = NULL,
              updated_at = NOW()
          WHERE id = $1
        `, [buyerId, deletedEmail]);
      }

      // Now safe to delete the user row
      await client.query('DELETE FROM users WHERE id = $1', [userId]);

      await client.query('COMMIT');
      return { deletedUserId: Number(userId), preservedHistory: true };
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error(`Error deleting user ${userId}:`, error);
      throw error;
    } finally {
      client.release();
    }
  }

  async overrideWithdrawalStatus({ id, status, reason, adminId }) {
    if (!['completed', 'failed'].includes(status)) {
      throw new AppError('Admin override status must be "completed" or "failed"', 400);
    }

    let request = await withdrawalRequestRepository.findByIdWithSeller(id);
    if (!request) throw new AppError('Withdrawal request not found', 404);

    if (['completed', 'failed'].includes(request.status)) {
      throw new AppError(`Already finalized as "${request.status}" — cannot override`, 400);
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // CANONICAL LOCK ORDERING POLICY (Level 1: Entity -> Level 2: Withdrawal Request):
      const { rows: [preview] } = await client.query(
        'SELECT id, seller_id, creator_id, buyer_id, status FROM withdrawal_requests WHERE id = $1',
        [id]
      );
      if (!preview) throw new AppError('Withdrawal request not found', 404);
      if (['completed', 'failed'].includes(preview.status)) {
        throw new AppError(`Already finalized as "${preview.status}" — cannot override`, 400);
      }

      // 1. Lock wallet owner entity FIRST
      if (preview.seller_id) {
        await sellerRepository.lockById(preview.seller_id, client);
      } else if (preview.creator_id) {
        await client.query('SELECT id FROM creators WHERE id = $1 FOR UPDATE', [preview.creator_id]);
      } else if (preview.buyer_id) {
        await client.query('SELECT id FROM buyers WHERE id = $1 FOR UPDATE', [preview.buyer_id]);
      }

      // 2. Lock withdrawal request row SECOND
      const lockedRequest = await withdrawalRequestRepository.findByIdWithSellerForUpdate(id, client);
      if (!lockedRequest) throw new AppError('Withdrawal request not found', 404);
      if (['completed', 'failed'].includes(lockedRequest.status)) {
        throw new AppError(`Already finalized as "${lockedRequest.status}" — cannot override`, 400);
      }

      request = lockedRequest;

      await withdrawalRequestRepository.markFinalized({
        id,
        status,
        processedBy: `admin:${adminId}`,
        metadataPatch: { admin_override: { reason, timestamp: new Date(), admin_id: adminId } }
      }, client);

      let newBalance = null;
      if (status === 'failed') {
        newBalance = await payoutService.refundToWallet(client, request);
      } else if (status === 'completed') {
        if (request.seller_id) {
          const { rows } = await client.query(
            `UPDATE sellers
             SET withdrawal_reserved_balance = GREATEST(COALESCE(withdrawal_reserved_balance, 0) - $1, 0),
                 updated_at = NOW()
             WHERE id = $2
             RETURNING balance`,
            [getWithdrawalReservedAmount(request), request.seller_id]
          );
          await LedgerService.appendEntry(client, {
            eventType: 'WITHDRAWAL_PAYOUT_SETTLED',
            entityType: 'seller',
            entityId: request.seller_id,
            withdrawalId: request.id,
            amount: 0,
            balanceAfter: Number.parseFloat(rows[0]?.balance ?? 0),
            payload: {
              adminId,
              reason: 'admin_override_completed'
            }
          });
        } else if (request.creator_id) {
          const { rows } = await client.query(
            `UPDATE creators
             SET withdrawal_reserved_balance = GREATEST(COALESCE(withdrawal_reserved_balance, 0) - $1, 0),
                 updated_at = NOW()
             WHERE id = $2
             RETURNING balance`,
            [getWithdrawalReservedAmount(request), request.creator_id]
          );
          await LedgerService.appendEntry(client, {
            eventType: 'WITHDRAWAL_PAYOUT_SETTLED',
            entityType: 'creator',
            entityId: request.creator_id,
            withdrawalId: request.id,
            amount: 0,
            balanceAfter: Number.parseFloat(rows[0]?.balance ?? 0),
            payload: {
              adminId,
              reason: 'admin_override_completed'
            }
          });
        } else if (request.buyer_id) {
          const { rows } = await client.query(
            `UPDATE buyers
             SET refund_withdrawal_reserved_balance = GREATEST(COALESCE(refund_withdrawal_reserved_balance, 0) - $1, 0),
                 updated_at = NOW()
             WHERE id = $2
             RETURNING refunds`,
            [getWithdrawalReservedAmount(request), request.buyer_id]
          );
          await LedgerService.appendEntry(client, {
            eventType: 'WITHDRAWAL_PAYOUT_SETTLED',
            entityType: 'buyer',
            entityId: request.buyer_id,
            withdrawalId: request.id,
            amount: 0,
            balanceAfter: Number.parseFloat(rows[0]?.refunds ?? 0),
            payload: {
              adminId,
              reason: 'admin_override_completed'
            }
          });
        }
      }

      await client.query('COMMIT');

      return {
        id,
        status,
        ...(newBalance !== null ? { refunded_balance: newBalance } : {})
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async getLedgerStatus() {
    const client = await pool.connect();
    try {
      const { rows: stats } = await client.query(`
        SELECT 
          COUNT(*)::int AS total_entries,
          COALESCE(MAX(sequence_number), 0)::bigint AS latest_sequence,
          COALESCE(MIN(sequence_number), 0)::bigint AS earliest_sequence
        FROM financial_ledger
      `);

      const { rows: lastEpochs } = await client.query(`
        SELECT epoch_id, start_sequence, end_sequence, entry_count, merkle_root, anchor_type, anchor_reference, status, created_at
        FROM ledger_epochs
        ORDER BY end_sequence DESC
        LIMIT 1
      `);

      const audit = await LedgerService.auditChainIntegrity(client, {
        fromSequence: Math.max(1, (Number(lastEpochs[0]?.end_sequence) || 1) - 50)
      });

      return {
        totalEntries: stats[0].total_entries,
        latestSequence: stats[0].latest_sequence,
        earliestSequence: stats[0].earliest_sequence,
        lastEpoch: lastEpochs[0] || null,
        chainIntegrity: {
          isValid: audit.isValid,
          checkedFromSequence: Math.max(1, (Number(lastEpochs[0]?.end_sequence) || 1) - 50),
          error: audit.reason || null
        }
      };
    } finally {
      client.release();
    }
  }

  async getLedgerEpochs({ limit = 50, offset = 0 } = {}) {
    const client = await pool.connect();
    try {
      const { rows } = await client.query(`
        SELECT epoch_id, epoch_uuid, start_sequence, end_sequence, entry_count, merkle_root, anchor_type, anchor_reference, status, created_at
        FROM ledger_epochs
        ORDER BY epoch_id DESC
        LIMIT $1 OFFSET $2
      `, [Math.min(Math.max(limit, 1), 100), Math.max(offset, 0)]);

      const { rows: countRows } = await client.query(`SELECT COUNT(*)::int AS total FROM ledger_epochs`);

      return {
        epochs: rows,
        total: countRows[0].total
      };
    } finally {
      client.release();
    }
  }

  async triggerLedgerAudit() {
    const client = await pool.connect();
    try {
      return await LedgerAuditService.auditAndAnchorEpoch(client);
    } finally {
      client.release();
    }
  }
}

export default new AdminService();
