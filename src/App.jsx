import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { v4 as uuid } from 'uuid';
import Toolbar from './components/Toolbar';
import UploadArea from './components/UploadArea';
import PdfViewer from './components/PdfViewer';
import SignaturePad from './components/SignaturePad';
import SignatureLibrary from './components/SignatureLibrary';
import ErrorBanner from './components/ErrorBanner';
import { exportSignedPdf, downloadPdf, isPdfFile } from './utils/pdf';

function isBrowserSupported() {
  try {
    return (
      typeof FileReader !== 'undefined' &&
      typeof Blob !== 'undefined' &&
      Boolean(document.createElement('canvas').getContext('2d'))
    );
  } catch {
    return false;
  }
}

export default function App() {
  const [file, setFile] = useState(null);
  const [signatures, setSignatures] = useState([]);
  const [placements, setPlacements] = useState([]);
  const [activeSignatureId, setActiveSignatureId] = useState(null);
  const [selectedPlacementId, setSelectedPlacementId] = useState(null);
  const [isModalOpen, setModalOpen] = useState(false);
  const [isExporting, setExporting] = useState(false);
  const [error, setError] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isBrowserSupported()) {
      setError(
        'Your browser does not support the features this app needs. Please use a recent version of Chrome, Firefox, Edge or Safari.',
      );
    }
  }, []);

  // Escape cancels placement mode or deselects the current instance.
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key !== 'Escape') return;
      setActiveSignatureId(null);
      setSelectedPlacementId(null);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const activeSignature = useMemo(
    () => signatures.find((s) => s.id === activeSignatureId) ?? null,
    [signatures, activeSignatureId],
  );

  const handleFileSelected = useCallback((selectedFile) => {
    setFile(selectedFile);
    setPlacements([]);
    setActiveSignatureId(null);
    setSelectedPlacementId(null);
    setError(null);
  }, []);

  const handleToolbarUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleToolbarFileChange = useCallback(
    (event) => {
      const selected = event.target.files?.[0];
      if (selected) {
        if (isPdfFile(selected)) {
          handleFileSelected(selected);
        } else {
          setError('That file is not a PDF. Please choose a .pdf document.');
        }
      }
      event.target.value = '';
    },
    [handleFileSelected],
  );

  const handleDocumentLoadError = useCallback((loadError) => {
    console.error('Failed to load PDF', loadError);
    setFile(null);
    setError(
      'This PDF could not be opened. It may be corrupted or password-protected.',
    );
  }, []);

  const handleSaveSignature = useCallback(
    ({ dataUrl, width, height }) => {
      const signature = { id: uuid(), dataUrl, width, height };
      setSignatures((prev) => [...prev, signature]);
      setModalOpen(false);
      // Arm placement mode right away when a document is already open.
      if (file) setActiveSignatureId(signature.id);
    },
    [file],
  );

  const handleDeleteSignature = useCallback((id) => {
    setSignatures((prev) => prev.filter((s) => s.id !== id));
    setActiveSignatureId((current) => (current === id ? null : current));
  }, []);

  const handlePlaceSignature = useCallback(
    (geometry) => {
      if (!activeSignature) return;
      const placement = {
        id: uuid(),
        image: activeSignature.dataUrl,
        ...geometry,
      };
      setPlacements((prev) => [...prev, placement]);
      setSelectedPlacementId(placement.id);
    },
    [activeSignature],
  );

  const handleChangePlacement = useCallback((id, patch) => {
    setPlacements((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    );
  }, []);

  const handleDeletePlacement = useCallback((id) => {
    setPlacements((prev) => prev.filter((p) => p.id !== id));
    setSelectedPlacementId((current) => (current === id ? null : current));
  }, []);

  const handleDuplicatePlacement = useCallback((id) => {
    setPlacements((prev) => {
      const source = prev.find((p) => p.id === id);
      if (!source) return prev;
      const copy = {
        ...source,
        id: uuid(),
        x: Math.min(source.x + 0.03, 1 - source.w),
        y: Math.min(source.y + 0.03, 1 - source.h),
      };
      setSelectedPlacementId(copy.id);
      return [...prev, copy];
    });
  }, []);

  const handleDownload = useCallback(async () => {
    if (!file || placements.length === 0) return;
    setExporting(true);
    try {
      const signedBytes = await exportSignedPdf(file, placements);
      downloadPdf(signedBytes, 'signed-document.pdf');
    } catch (exportError) {
      console.error('Export failed', exportError);
      setError('The signed PDF could not be generated. Please try again.');
    } finally {
      setExporting(false);
    }
  }, [file, placements]);

  const dismissError = useCallback(() => setError(null), []);
  const openModal = useCallback(() => setModalOpen(true), []);
  const closeModal = useCallback(() => setModalOpen(false), []);

  return (
    <div className="app">
      <Toolbar
        fileName={file?.name}
        hasDocument={Boolean(file)}
        hasPlacements={placements.length > 0}
        isExporting={isExporting}
        onUploadClick={handleToolbarUpload}
        onCreateSignature={openModal}
        onDownload={handleDownload}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="visually-hidden"
        onChange={handleToolbarFileChange}
        tabIndex={-1}
        aria-hidden="true"
      />

      {error && <ErrorBanner message={error} onDismiss={dismissError} />}

      <div className="app__body">
        <SignatureLibrary
          signatures={signatures}
          activeSignatureId={activeSignatureId}
          onSelect={setActiveSignatureId}
          onDelete={handleDeleteSignature}
          onCreate={openModal}
        />

        <main className="viewer" aria-label="Document viewer">
          {file ? (
            <PdfViewer
              file={file}
              placements={placements}
              activeSignature={activeSignature}
              selectedPlacementId={selectedPlacementId}
              onPlaceSignature={handlePlaceSignature}
              onSelectPlacement={setSelectedPlacementId}
              onChangePlacement={handleChangePlacement}
              onDeletePlacement={handleDeletePlacement}
              onDuplicatePlacement={handleDuplicatePlacement}
              onLoadError={handleDocumentLoadError}
            />
          ) : (
            <UploadArea onFileSelected={handleFileSelected} onError={setError} />
          )}
        </main>
      </div>

      {isModalOpen && (
        <SignaturePad
          onSave={handleSaveSignature}
          onClose={closeModal}
          onError={setError}
        />
      )}
    </div>
  );
}
