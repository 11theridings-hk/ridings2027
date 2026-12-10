/**
 * Optional alias for the standard inbound webhook:
 *   {APP_BASE_URL}/api/webhooks/whatappbot
 *
 * Prefer registering `{APP_BASE_URL}/api/whatsapp/inbound` in Gateway admin.
 * Same HMAC + processInboundEvent pipeline (re-export).
 */
export { POST } from '@/app/api/whatsapp/inbound/route'
