/**
 * Gateway registration path used by Ridings Railway:
 *   {APP_BASE_URL}/api/webhooks/whatappbot
 *
 * Same HMAC + processInboundEvent pipeline as `/api/whatsapp/inbound`
 * (canonical processor). Spelling `whatappbot` matches Gateway / user registration.
 */
export { POST } from '@/app/api/whatsapp/inbound/route'
