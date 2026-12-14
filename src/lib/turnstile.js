/**
 * Cloudflare Turnstile (invisible) helper. No-op when VITE_TURNSTILE_SITE_KEY is empty.
 */
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
export const turnstileEnabled = !!SITE_KEY;

let scriptPromise = null;
let widgetId = null;
let pending = null;

function loadScript() {
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      if (window.turnstile) return resolve(window.turnstile);
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.defer = true;
      s.onload = () => resolve(window.turnstile);
      s.onerror = () => reject(new Error('Could not load bot protection.'));
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

async function ensureWidget() {
  const ts = await loadScript();
  if (widgetId !== null) return ts;
  let el = document.getElementById('turnstile-container');
  if (!el) {
    el = document.createElement('div');
    el.id = 'turnstile-container';
    el.style.position = 'fixed';
    el.style.bottom = '16px';
    el.style.right = '16px';
    el.style.zIndex = '60';
    document.body.appendChild(el);
  }
  widgetId = ts.render(el, {
    sitekey: SITE_KEY,
    execution: 'execute',
    appearance: 'interaction-only',
    callback: (token) => {
      pending?.resolve(token);
      pending = null;
    },
    'error-callback': () => {
      pending?.reject(new Error('Bot check failed. Please try again.'));
      pending = null;
    },
  });
  return ts;
}

/** Returns a fresh single-use token, or null when Turnstile is not configured. */
export async function getTurnstileToken() {
  if (!turnstileEnabled) return null;
  const ts = await ensureWidget();
  return new Promise((resolve, reject) => {
    pending = { resolve, reject };
    ts.reset(widgetId);
    ts.execute(widgetId);
    setTimeout(() => {
      if (pending) {
        pending.reject(new Error('Bot check timed out. Please try again.'));
        pending = null;
      }
    }, 20000);
  });
}
