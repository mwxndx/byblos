import { query } from '../../../infrastructure/database/database.js';

const ORDER_STATUS_SELECT = `
  SELECT po.id,
         po.order_number,
         po.status,
         po.payment_status,
         po.buyer_id,
         po.buyer_email,
         po.metadata AS order_metadata,
         po.client_checkout_token,
         po.created_at,
         p.id AS payment_id,
         p.status AS payment_record_status,
         p.provider_reference,
         p.api_ref,
         p.created_at AS payment_created_at,
         p.metadata AS payment_metadata
  FROM product_orders po
  LEFT JOIN LATERAL (
    SELECT p.id, p.status, p.provider_reference, p.api_ref, p.created_at, p.metadata
    FROM payments p
    WHERE p.metadata->>'order_id' = po.id::text
       OR p.invoice_id = po.id::text
    ORDER BY p.created_at DESC, p.id DESC
    LIMIT 1
  ) p ON true
  WHERE po.order_number = $1
  LIMIT 1
`;

/**
 * Fetches the public order status row joined with the latest matching
 * payment, by order_number.
 *
 * @param {string|number} identifier
 * @returns {Promise<object|null>}
 */
export async function findStatusByIdentifier(identifier) {
  const { rows } = await query(ORDER_STATUS_SELECT, [String(identifier)]);
  return rows[0] || null;
}

/**
 * Merges a metadata patch into a payment row and bumps updated_at.
 * Used by the public order-status poll to throttle provider calls and
 * stash the most recent provider snapshot.
 *
 * @param {object} input
 * @param {number} input.paymentId
 * @param {object} input.metadataPatch  Will be JSON-stringified into the merge.
 * @returns {Promise<void>}
 */
export async function mergePaymentMetadata({ paymentId, metadataPatch }) {
  const sql = `
    UPDATE payments
    SET metadata = COALESCE(metadata, '{}'::jsonb) || $2::jsonb,
        updated_at = NOW()
    WHERE id = $1
  `;
  await query(sql, [paymentId, JSON.stringify(metadataPatch)]);
}

/**
 * Looks up a verified buyer for a paid order presenting a matching client_checkout_token,
 * attaching buyer_id onto the order if it was still null.
 */
export async function findAndAttachVerifiedBuyerForAutoLogin(orderNumber, clientCheckoutToken) {
  const { rows } = await query(
    `SELECT u.id AS user_id, b.id AS buyer_id, po.id AS order_id, po.buyer_id AS current_buyer_id
       FROM product_orders po
       LEFT JOIN buyers b ON (b.id = po.buyer_id OR LOWER(b.email) = LOWER(po.buyer_email))
       LEFT JOIN users u ON u.id = b.user_id
      WHERE po.order_number = $1
        AND po.client_checkout_token = $2
        AND u.is_verified = true
      ORDER BY (po.buyer_id = b.id) DESC, b.id DESC NULLS LAST
      LIMIT 1`,
    [orderNumber, clientCheckoutToken]
  );

  const row = rows[0] || null;
  if (row?.user_id && row?.buyer_id && !row.current_buyer_id) {
    await query(
      `UPDATE product_orders SET buyer_id = $1 WHERE id = $2 AND buyer_id IS NULL`,
      [row.buyer_id, row.order_id]
    );
  }
  return row;
}

/**
 * Lists digital product items belonging to an order.
 */
export async function findDigitalOrderItems(orderId) {
  const { rows } = await query(
    `SELECT oi.product_id, p.name, p.digital_file_name
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = $1
        AND (p.product_type = 'digital' OR p.is_digital = true)`,
    [orderId]
  );
  return rows;
}

/**
 * Marks a pending payment record as failed when the buyer cancels a timed-out prompt.
 */
export async function markPendingPaymentCancelledByBuyer(paymentId) {
  await query(
    `UPDATE payments
        SET status = 'failed'::payment_status,
            metadata = COALESCE(metadata, '{}'::jsonb) || '{"cancelled_by_buyer": true, "cancellation_reason": "prompt_timeout"}'::jsonb,
            updated_at = NOW()
      WHERE id = $1 AND status = 'pending'::payment_status`,
    [paymentId]
  );
}
