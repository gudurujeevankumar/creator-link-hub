import { useState } from 'react';
import { BookOpen, ExternalLink } from 'lucide-react';
import { PLACEHOLDER_IMAGE } from '../../utils/constants.js';
import { formatDisplayDate } from '../../utils/dateUtils.js';
import { getFaviconUrl, isValidHttpUrl } from '../../utils/validation.js';

export default function ResourceCard({ resource }) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeUrl = isValidHttpUrl(resource.url) ? resource.url : null;
  const hasCustomImage = Boolean(resource.image && resource.image !== PLACEHOLDER_IMAGE);
  const faviconUrl = !hasCustomImage ? getFaviconUrl(safeUrl) : null;
  const displaySrc = !imgFailed ? (hasCustomImage ? resource.image : faviconUrl) : null;

  const content = (
    <>
      <div className="link-card__left">
        {displaySrc ? (
          <img
            src={displaySrc}
            alt={resource.title}
            className={`link-card__thumb${!hasCustomImage ? ' link-card__thumb--favicon' : ''}`}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="link-card__icon-box" aria-hidden="true">
            <BookOpen size={20} />
          </div>
        )}

        <div className="link-card__content">
          <h2 className="link-card__title">{resource.title}</h2>
          <p className="link-card__desc">{resource.description}</p>
          {(resource.category || resource.publishedAt) && (
            <div className="link-card__meta">
              {resource.category && (
                <span className="badge badge--category">{resource.category}</span>
              )}
              {resource.publishedAt && (
                <time
                  dateTime={resource.publishedAt}
                  style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}
                >
                  {formatDisplayDate(resource.publishedAt)}
                </time>
              )}
            </div>
          )}
        </div>
      </div>

      <span className="link-card__ext" aria-hidden="true">
        <ExternalLink size={17} />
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
