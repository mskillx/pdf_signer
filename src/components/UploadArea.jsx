import { memo, useCallback, useRef, useState } from 'react';
import { isPdfFile } from '../utils/pdf';

function UploadArea({ onFileSelected, onError }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = useCallback(
    (file) => {
      if (!isPdfFile(file)) {
        onError('That file is not a PDF. Please choose a .pdf document.');
        return;
      }
      onFileSelected(file);
    },
    [onFileSelected, onError],
  );

  const handleDrop = useCallback(
    (event) => {
      event.preventDefault();
      setIsDragging(false);
      const file = event.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const handleDragOver = useCallback((event) => {
    event.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => setIsDragging(false), []);

  const handleInputChange = useCallback(
    (event) => {
      const file = event.target.files?.[0];
      if (file) handleFile(file);
      event.target.value = '';
    },
    [handleFile],
  );

  return (
    <div
      className={`upload-area${isDragging ? ' upload-area--dragging' : ''}`}
      role="button"
      tabIndex={0}
      aria-label="Upload a PDF document. Drag and drop a file here, or press Enter to browse."
      onClick={() => inputRef.current?.click()}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <div className="upload-area__icon" aria-hidden="true">
        📄
      </div>
      <p className="upload-area__title">Drag &amp; drop your PDF here</p>
      <p className="upload-area__hint">or click to browse your files</p>
      <p className="upload-area__privacy">
        Your document never leaves this browser — nothing is uploaded or stored.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="visually-hidden"
        onChange={handleInputChange}
        tabIndex={-1}
        aria-hidden="true"
      />
    </div>
  );
}

export default memo(UploadArea);
