import { memo, useCallback } from 'react';
import { Rnd } from 'react-rnd';

const RESIZE_HANDLES = {
  top: false,
  right: false,
  bottom: false,
  left: false,
  topRight: true,
  bottomRight: true,
  bottomLeft: true,
  topLeft: true,
};

/**
 * One placed signature instance on a PDF page.
 * Placement geometry is normalized (fractions of the page size);
 * this component converts to pixels for react-rnd and back on change.
 */
function DraggableSignature({
  placement,
  pageWidth,
  pageHeight,
  isSelected,
  onSelect,
  onChange,
  onDelete,
  onDuplicate,
}) {
  const { id } = placement;

  const handleDragStop = useCallback(
    (event, data) => {
      onChange(id, { x: data.x / pageWidth, y: data.y / pageHeight });
    },
    [id, pageWidth, pageHeight, onChange],
  );

  const handleResizeStop = useCallback(
    (event, direction, ref, delta, position) => {
      onChange(id, {
        x: position.x / pageWidth,
        y: position.y / pageHeight,
        w: ref.offsetWidth / pageWidth,
        h: ref.offsetHeight / pageHeight,
      });
    },
    [id, pageWidth, pageHeight, onChange],
  );

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        onDelete(id);
      }
    },
    [id, onDelete],
  );

  return (
    <Rnd
      bounds="parent"
      size={{
        width: placement.w * pageWidth,
        height: placement.h * pageHeight,
      }}
      position={{
        x: placement.x * pageWidth,
        y: placement.y * pageHeight,
      }}
      lockAspectRatio
      enableResizing={isSelected ? RESIZE_HANDLES : false}
      minWidth={32}
      onDragStart={() => onSelect(id)}
      onDragStop={handleDragStop}
      onResizeStop={handleResizeStop}
      className={`placed-signature${
        isSelected ? ' placed-signature--selected' : ''
      }`}
    >
      <div
        className="placed-signature__inner"
        role="img"
        tabIndex={0}
        aria-label={`Placed signature on page ${placement.page}. Press Delete to remove.`}
        onClick={(event) => {
          event.stopPropagation();
          onSelect(id);
        }}
        onKeyDown={handleKeyDown}
        onFocus={() => onSelect(id)}
      >
        <img
          src={placement.image}
          alt=""
          className="placed-signature__img"
          draggable={false}
        />
        {isSelected && (
          <div className="placed-signature__actions">
            <button
              type="button"
              className="placed-signature__action"
              aria-label="Duplicate signature"
              title="Duplicate"
              onClick={(event) => {
                event.stopPropagation();
                onDuplicate(id);
              }}
            >
              ⧉
            </button>
            <button
              type="button"
              className="placed-signature__action placed-signature__action--danger"
              aria-label="Delete signature"
              title="Delete"
              onClick={(event) => {
                event.stopPropagation();
                onDelete(id);
              }}
            >
              ×
            </button>
          </div>
        )}
      </div>
    </Rnd>
  );
}

export default memo(DraggableSignature);
