import { memo, useEffect } from 'react';

const AUTO_DISMISS_MS = 7000;

function ErrorBanner({ message, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <div className="error-banner" role="alert">
      <span className="error-banner__icon" aria-hidden="true">
        ⚠️
      </span>
      <span className="error-banner__message">{message}</span>
      <button
        type="button"
        className="error-banner__close"
        aria-label="Dismiss error message"
        onClick={onDismiss}
      >
        ×
      </button>
    </div>
  );
}

export default memo(ErrorBanner);
