import { memo } from 'react';

function Toolbar({
  fileName,
  hasDocument,
  hasPlacements,
  isExporting,
  onUploadClick,
  onCreateSignature,
  onDownload,
}) {
  return (
    <header className="toolbar">
      <div className="toolbar__brand">
        <span className="toolbar__logo" aria-hidden="true">
          ✒️
        </span>
        <h1 className="toolbar__title">PDF Signer</h1>
        {fileName && (
          <span className="toolbar__filename" title={fileName}>
            {fileName}
          </span>
        )}
      </div>

      <div className="toolbar__actions">
        <button type="button" className="btn btn--ghost" onClick={onUploadClick}>
          {hasDocument ? 'Replace PDF' : 'Upload PDF'}
        </button>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={onCreateSignature}
        >
          Create Signature
        </button>
        <button
          type="button"
          className="btn btn--primary"
          onClick={onDownload}
          disabled={!hasDocument || !hasPlacements || isExporting}
          aria-label="Download signed PDF"
        >
          {isExporting ? 'Preparing…' : 'Download Signed PDF'}
        </button>
      </div>
    </header>
  );
}

export default memo(Toolbar);
