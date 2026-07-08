import { memo, useCallback, useLayoutEffect, useRef, useState } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import useFocusTrap from '../hooks/useFocusTrap';
import { trimSignatureCanvas } from '../utils/signature';

const CANVAS_HEIGHT = 220;

/**
 * Modal dialog with a drawable signature canvas (mouse + touch).
 * Saving produces a trimmed, transparent PNG kept only in React state.
 */
function SignaturePad({ onSave, onClose, onError }) {
  const dialogRef = useRef(null);
  const padRef = useRef(null);
  const canvasWrapRef = useRef(null);
  const [canvasWidth, setCanvasWidth] = useState(0);

  useFocusTrap(dialogRef, onClose);

  // Size the canvas to its container once the modal is laid out, so the
  // drawing coordinates match the pointer position exactly.
  useLayoutEffect(() => {
    const measure = () =>
      setCanvasWidth(canvasWrapRef.current?.clientWidth ?? 0);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const handleClear = useCallback(() => {
    padRef.current?.clear();
  }, []);

  const handleSave = useCallback(() => {
    const pad = padRef.current;
    if (!pad || pad.isEmpty()) {
      onError('Your signature is empty. Draw something before saving.');
      return;
    }
    const trimmed = trimSignatureCanvas(pad.getCanvas());
    if (!trimmed) {
      onError('Your signature is empty. Draw something before saving.');
      return;
    }
    onSave(trimmed);
  }, [onSave, onError]);

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="signature-modal-title"
      >
        <h2 id="signature-modal-title" className="modal__title">
          Create your signature
        </h2>
        <p className="modal__hint">
          Draw below using your mouse or finger. The background stays
          transparent.
        </p>

        <div ref={canvasWrapRef} className="signature-canvas-wrap">
          {canvasWidth > 0 && (
            <SignatureCanvas
              ref={padRef}
              penColor="#1a1f36"
              minWidth={1.2}
              maxWidth={2.8}
              canvasProps={{
                width: canvasWidth,
                height: CANVAS_HEIGHT,
                className: 'signature-canvas',
                'aria-label': 'Signature drawing area',
              }}
            />
          )}
        </div>

        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={handleClear}>
            Clear
          </button>
          <div className="modal__actions-right">
            <button type="button" className="btn btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleSave}
            >
              Save Signature
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default memo(SignaturePad);
