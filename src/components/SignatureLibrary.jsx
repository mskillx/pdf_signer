import { memo } from 'react';

/**
 * Sidebar listing every signature the user has created.
 * Selecting one arms "placement mode": the next click on the
 * document drops that signature onto the page.
 */
function SignatureLibrary({
  signatures,
  activeSignatureId,
  onSelect,
  onDelete,
  onCreate,
}) {
  return (
    <aside className="sidebar" aria-label="Signature library">
      <div className="sidebar__header">
        <h2 className="sidebar__title">Signatures</h2>
        <button
          type="button"
          className="btn btn--small btn--secondary"
          onClick={onCreate}
          aria-label="Create a new signature"
        >
          + New
        </button>
      </div>

      {signatures.length === 0 ? (
        <p className="sidebar__empty">
          No signatures yet. Click <strong>Create Signature</strong> to draw
          your first one.
        </p>
      ) : (
        <>
          <p className="sidebar__hint">
            Select a signature, then click on the document to place it.
          </p>
          <ul className="signature-list">
            {signatures.map((signature, index) => {
              const isActive = signature.id === activeSignatureId;
              return (
                <li key={signature.id} className="signature-list__item">
                  <button
                    type="button"
                    className={`signature-card${
                      isActive ? ' signature-card--active' : ''
                    }`}
                    aria-pressed={isActive}
                    aria-label={`Signature ${index + 1}${
                      isActive ? ', selected for placement' : ''
                    }`}
                    onClick={() => onSelect(isActive ? null : signature.id)}
                  >
                    <img
                      src={signature.dataUrl}
                      alt=""
                      className="signature-card__img"
                      draggable={false}
                    />
                  </button>
                  <button
                    type="button"
                    className="signature-card__delete"
                    aria-label={`Delete signature ${index + 1}`}
                    title="Delete signature"
                    onClick={() => onDelete(signature.id)}
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </aside>
  );
}

export default memo(SignatureLibrary);
