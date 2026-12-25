/*
 * Content-Security-Policy for the production build.
 *
 * GitHub Pages cannot send custom response headers, so the policy is delivered
 * as a <meta> element. Browsers ignore `frame-ancestors`, `report-uri` and
 * `sandbox` in a <meta> policy, so those are deliberately not listed here.
 *
 * Everything the site loads is same-origin. If you add an external script,
 * font, image, embed or API, add its origin to the matching directive below.
 */
export const cspDirectives = {
  "default-src": ["'none'"],
  "script-src": ["'self'"],
  "worker-src": ["'self'"], // pdf.js worker
  "style-src": ["'self'"],
  "img-src": ["'self'"],
  "media-src": ["'self'"], // project videos
  "font-src": ["'self'"],
  "connect-src": ["'self'"], // pdf.js fetches the CV
  "base-uri": ["'none'"],
  "form-action": ["'none'"],
};

export const serializeCsp = (directives = cspDirectives) =>
  Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(" ")}`)
    .join("; ");
