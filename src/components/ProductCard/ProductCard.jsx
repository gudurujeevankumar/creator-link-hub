import { useState } from 'react';
import { ExternalLink, Info, ShoppingBag } from 'lucide-react';
import { PLACEHOLDER_IMAGE } from '../../utils/constants.js';
import { getFaviconUrl, isValidHttpUrl } from '../../utils/validation.js';

export default function ProductCard({ product }) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeUrl = isValidHttpUrl(product.url) ? product.url : null;
  const hasCustomImage = Boolean(product.image && product.image !== PLACEHOLDER_IMAGE);
  const faviconUrl = !hasCustomImage ? getFaviconUrl(safeUrl) : null;
  const displaySrc = !imgFailed ? (hasCustomImage ? product.image : faviconUrl) : null;

  const content = (
    <>
      <div className="link-card__left">
        {displaySrc ? (
          <img
            src={displaySrc}
            alt={product.title}
            className={`link-card__thumb${!hasCustomImage ? ' link-card__thumb--favicon' : ''}`}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="link-card__icon-box" aria-hidden="true">
            <ShoppingBag size={20} />
          </div>
        )}

        <div className="link-card__content">
          <h2 className="link-card__title">{product.title}</h2>
          <p className="link-card__desc">{product.description}</p>
          <div className="link-card__meta">
            {product.category && (
              <span className="badge badge--category">{product.category}</span>
            )}
            {product.priceLabel && (
              <span className="badge badge--price">{product.priceLabel}</span>
            )}
            {product.affiliateDisclosure && (
              <span className="affiliate-note">
                <Info size={12} aria-hidden="true" />
                Affiliate link
              </span>
            )}
          </div>
        </div>
      </div>

      <span className="link-card__ext" aria-hidden="true">
        <span>View Product</span>
        <ExternalLink size={15} />
      </span>
    </>
  );

  if (!safeUrl) {
    return <div className="link-card">{content}</div>;
  }

  return (
    <a
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="link-card"
    >
      {content}
    </a>
  );
}
