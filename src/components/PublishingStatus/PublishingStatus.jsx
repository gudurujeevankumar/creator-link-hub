import { AlertTriangle, CheckCircle2, Clock, Loader2, UploadCloud, XCircle } from 'lucide-react';
import { PUBLISH_STATUS } from '../../utils/constants.js';

export default function PublishingStatus({
  status,
  draftCount = 0,
  result = null,
  error = null,
  onPublish,
  onDiscardDraft,
}) {
  const isBusy = status === PUBLISH_STATUS.PUBLISHING;
  const hasDrafts = draftCount > 0;

  return (
    <section className="publish-banner" aria-live="polite" aria-label="Publishing status">
      <div className="publish-banner__info">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {status === PUBLISH_STATUS.IDLE && (
            <span className="status-pill status-pill--published">
              <CheckCircle2 size={14} aria-hidden="true" />
              Synced with GitHub
            </span>
          )}
          {status === PUBLISH_STATUS.DRAFT && (
            <span className="status-pill status-pill--draft">
              <Clock size={14} aria-hidden="true" />
              DRAFT ({draftCount} pending {draftCount === 1 ? 'change' : 'changes'})
            </span>
          )}
          {status === PUBLISH_STATUS.PUBLISHING && (
            <span className="status-pill status-pill--publishing">
              <Loader2 size={14} className="spin" aria-hidden="true" />
              PUBLISHING...
            </span>
          )}
          {status === PUBLISH_STATUS.PUBLISHED && (
            <span className="status-pill status-pill--published">
              <CheckCircle2 size={14} aria-hidden="true" />
              PUBLISHED
            </span>
          )}
          {status === PUBLISH_STATUS.CONFLICT && (
            <span className="status-pill status-pill--conflict">
              <AlertTriangle size={14} aria-hidden="true" />
              CONFLICT
            </span>
          )}
          {status === PUBLISH_STATUS.FAILED && (
            <span className="status-pill status-pill--failed">
              <XCircle size={14} aria-hidden="true" />
              FAILED
            </span>
          )}
        </div>

        {status === PUBLISH_STATUS.DRAFT && (
          <p className="publish-banner__detail" style={{ margin: 0 }}>
            Batch multiple edits before publishing to save Netlify production deploy credits.
          </p>
        )}

        {status === PUBLISH_STATUS.PUBLISHED && result && (
          <p className="publish-banner__detail" style={{ margin: 0 }}>
            Commit <code>{result.commitSha?.slice(0, 7)}</code> by{' '}
            <strong>{result.authorName || 'authenticated user'}</strong> ·{' '}
            {result.commitUrl && (
              <a
                href={result.commitUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="publish-banner__link"
              >
                View commit on GitHub
              </a>
            )}
          </p>
        )}

        {(status === PUBLISH_STATUS.FAILED || status === PUBLISH_STATUS.CONFLICT) && error && (
          <p className="publish-banner__detail" style={{ margin: 0, color: 'var(--status-failed)' }}>
            {error} (Your draft changes are preserved.)
          </p>
        )}
      </div>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {hasDrafts && onDiscardDraft && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onDiscardDraft}
            disabled={isBusy}
          >
            Discard Drafts
          </button>
        )}
        {hasDrafts && onPublish && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onPublish}
            disabled={isBusy}
          >
            {isBusy ? (
              <Loader2 size={15} className="spin" aria-hidden="true" />
            ) : (
              <UploadCloud size={15} aria-hidden="true" />
            )}
            {isBusy ? 'Publishing...' : 'Publish Batch'}
          </button>
        )}
      </div>
    </section>
  );
}
