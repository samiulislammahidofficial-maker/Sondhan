import crypto from 'node:crypto';

export const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
export const md5 = (s) => crypto.createHash('md5').update(String(s)).digest('hex');

export function hashIp(ip) {
  const salt = process.env.IP_HASH_SALT || 'sondhan-dev-salt';
  return sha256(`${salt}:${ip}`);
}

/** Normalizes a free-text identifier to a stable key (used for tags / opt-out). */
export function identifierKey(type, value) {
  const v = String(value || '').trim().toLowerCase();
  if (!v) return '';
  if (type === 'phone') return `phone:${v.replace(/[^\d+]/g, '')}`;
  if (type === 'email') return `email:${v}`;
  if (type === 'username') return `user:${v.replace(/^@/, '')}`;
  if (type === 'url') return `url:${v}`;
  return `${type}:${v.replace(/\s+/g, ' ')}`;
}

export const idHash = (type, value) => sha256(identifierKey(type, value));
