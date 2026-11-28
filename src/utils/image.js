// Cloudinary delivery transformations: resize + modern format (webp/avif) + auto quality.
// Dish photos are uploaded full size (often 100–300 KB); a card needs ~25–40 KB.

const CLD_HOST = 'res.cloudinary.com';
const UPLOAD = '/image/upload/';

/** True when the segment right after /upload/ already is a transformation (e.g. "w_400,c_fill"). */
const hasTransformation = (afterUpload) => /^[a-z]{1,3}_[^/]*\//.test(afterUpload) && !/^v\d+\//.test(afterUpload);

/**
 * Returns a resized Cloudinary URL. Non-Cloudinary URLs (or already-transformed ones) are returned unchanged.
 * @param {string} url
 * @param {{ w?: number, h?: number, fit?: 'fill' | 'limit' }} opts
 */
export const cldImage = (url, { w, h, fit = 'fill' } = {}) => {
  if (!url || typeof url !== 'string' || !url.includes(CLD_HOST)) return url;
  const i = url.indexOf(UPLOAD);
  if (i < 0) return url;
  const after = url.slice(i + UPLOAD.length);
  if (hasTransformation(after)) return url;

  const parts = ['f_auto', 'q_auto', `c_${fit}`];
  if (w) parts.push(`w_${Math.round(w)}`);
  if (h) parts.push(`h_${Math.round(h)}`);
  return `${url.slice(0, i + UPLOAD.length)}${parts.join(',')}/${after}`;
};

/** "url 1x, url2x 2x" for sharp images on high-DPI screens; undefined for non-Cloudinary URLs. */
export const cldSrcSet = (url, { w, h, fit = 'fill' } = {}) => {
  const one = cldImage(url, { w, h, fit });
  if (one === url) return undefined;
  const two = cldImage(url, { w: w && w * 2, h: h && h * 2, fit });
  return `${one} 1x, ${two} 2x`;
};
