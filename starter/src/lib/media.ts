import siteConfig from '../../site.config.mjs';

/**
 * Resolves a logical media key (e.g. "products/hex-bolt/main.webp")
 * according to the active media mode ('local' or 'r2' custom domain).
 */
export function resolveMediaUrl(key: string): string {
  if (!key) return '';
  if (/^https?:\/\//i.test(key) || key.startsWith('/')) return key;
  const cleanKey = key.replace(/^\/+/, '');
  if (siteConfig.media?.mode === 'r2' && siteConfig.media?.r2BaseUrl) {
    return `${siteConfig.media.r2BaseUrl.replace(/\/+$/, '')}/${cleanKey}`;
  }
  return `/media/${cleanKey}`;
}
