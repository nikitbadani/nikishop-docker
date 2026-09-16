import { useState } from 'react';
import { Package } from 'lucide-react';
import { API_BASE_URL } from '../api/client';
import './ProductImage.css';

// Turns whatever is stored in the DB's `image_url` column into something
// the browser can actually fetch:
//  - Already a full URL (http://... or https://...) - e.g. a hosted/CDN
//    image - used as-is.
//  - A relative path (e.g. "/static/apple.jpg", served by Flask's static
//    folder) - resolved against the API's own origin (VITE_API_URL), NOT
//    the frontend's origin. This is what makes image paths portable: the
//    DB only ever needs to store "/static/apple.jpg", which is identical
//    on every machine regardless of local folder names or OS, and this
//    component completes it into a real URL using whichever backend the
//    app is currently pointed at.
function resolveImageSrc(src) {
  if (!src) return null;
  if (/^https?:\/\//i.test(src)) return src;
  return `${API_BASE_URL}${src.startsWith('/') ? '' : '/'}${src}`;
}

// Renders a real product photo when one exists on the inventory row, and a
// clean line-icon placeholder otherwise (or if the image URL 404s) - no
// more emoji stand-ins.
export default function ProductImage({ src, alt, size = 'md' }) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveImageSrc(src);
  const showFallback = !resolvedSrc || failed;

  return (
    <div className={`product-image product-image--${size}`}>
      {showFallback ? (
        <Package className="product-image__fallback-icon" strokeWidth={1.5} aria-hidden="true" />
      ) : (
        <img
          src={resolvedSrc}
          alt={alt}
          className="product-image__img"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
