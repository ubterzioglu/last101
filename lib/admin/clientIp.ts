/**
 * Admin code keeps importing from here; the single implementation lives in
 * lib/security/client-ip.ts (right-most X-Forwarded-For entry, keyed IP hash).
 */
export { getClientIp, hashIp, type HeaderSource } from '@/lib/security/client-ip';
