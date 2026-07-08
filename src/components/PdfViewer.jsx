import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import useOnScreen from '../hooks/useOnScreen';
import DraggableSignature from './DraggableSignature';

// Bundle the pdf.js worker with Vite instead of loading it from a CDN,
// so the app works fully offline inside the Docker container.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

const MAX_PAGE_WIDTH = 880;
const DEFAULT_ASPECT = Math.SQRT2; // A4 height/width, used before a page loads
const DEFAULT_PLACEMENT_WIDTH = 0.25; // fraction of page width

/** A single lazily-rendered page plus its signature overlay. */
const PdfPage = memo(function PdfPage({
  pageNumber,
  pageWidth,
  placements,
  isPlacing,
  selectedPlacementId,
  onPagePointerDown,
  onSelectPlacement,
  onChangePlacement,
  onDeletePlacement,
  onDuplicatePlacement,
}) {
  const containerRef = useRef(null);
  const isVisible = useOnScreen(containerRef, '900px');
  const [aspect, setAspect] = useState(null);

  const pageHeight = pageWidth * (aspect ?? DEFAULT_ASPECT);

  const handleLoadSuccess = useCallback((page) => {
    setAspect(page.originalHeight / page.originalWidth);
  }, []);

  return (
    <div
      ref={containerRef}
      className={`pdf-page${isPlacing ? ' pdf-page--placing' : ''}`}
      style={{ width: pageWidth, height: pageHeight }}
      data-page-number={pageNumber}
    >
      {isVisible ? (
        <Page
          pageNumber={pageNumber}
          width={pageWidth}
          renderTextLayer={false}
          renderAnnotationLayer={false}
          onLoadSuccess={handleLoadSuccess}
          loading={<div className="pdf-page__placeholder" />}
        />
      ) : (
        <div className="pdf-page__placeholder" />
      )}

      {/* Overlay hosting placed signatures; also the click target for placement */}
      <div
        className="pdf-page__overlay"
        onPointerDown={(event) => {
          if (event.target === event.currentTarget) {
            onPagePointerDown(event, pageNumber, pageWidth, pageHeight);
          }
        }}
      >
        {placements.map((placement) => (
          <DraggableSignature
            key={placement.id}
            placement={placement}
            pageWidth={pageWidth}
            pageHeight={pageHeight}
            isSelected={placement.id === selectedPlacementId}
            onSelect={onSelectPlacement}
            onChange={onChangePlacement}
            onDelete={onDeletePlacement}
            onDuplicate={onDuplicatePlacement}
          />
        ))}
      </div>

      <span className="pdf-page__number" aria-hidden="true">
        {pageNumber}
      </span>
    </div>
  );
});

/**
 * Scrollable multi-page PDF viewer. Pages render lazily as they
 * approach the viewport; each page carries an overlay where signatures
 * can be placed, dragged, resized, duplicated and deleted.
 */
function PdfViewer({
  file,
  placements,
  activeSignature,
  selectedPlacementId,
  onPlaceSignature,
  onSelectPlacement,
  onChangePlacement,
  onDeletePlacement,
  onDuplicatePlacement,
  onLoadError,
}) {
  const scrollRef = useRef(null);
  const [numPages, setNumPages] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const pageWidth = Math.max(
    280,
    Math.min(MAX_PAGE_WIDTH, containerWidth - 48),
  );

  const handleLoadSuccess = useCallback((pdf) => {
    setNumPages(pdf.numPages);
  }, []);

  const placementsByPage = useMemo(() => {
    const map = new Map();
    for (const placement of placements) {
      const list = map.get(placement.page) ?? [];
      list.push(placement);
      map.set(placement.page, list);
    }
    return map;
  }, [placements]);

  const isPlacing = Boolean(activeSignature);

  const handlePagePointerDown = useCallback(
    (event, pageNumber, width, height) => {
      // Clicking empty page space deselects any selected instance.
      onSelectPlacement(null);
      if (!activeSignature) return;

      const rect = event.currentTarget.getBoundingClientRect();
      const clickX = (event.clientX - rect.left) / width;
      const clickY = (event.clientY - rect.top) / height;

      // Size the new instance and center it on the click point, clamped
      // so it stays fully on the page.
      const w = DEFAULT_PLACEMENT_WIDTH;
      const imageAspect = activeSignature.height / activeSignature.width;
      const h = (w * width * imageAspect) / height;
      const x = Math.min(Math.max(clickX - w / 2, 0), 1 - w);
      const y = Math.min(Math.max(clickY - h / 2, 0), Math.max(1 - h, 0));

      onPlaceSignature({ page: pageNumber, x, y, w, h });
    },
    [activeSignature, onPlaceSignature, onSelectPlacement],
  );

  const memoizedEmptyArray = useMemo(() => [], []);

  return (
    <div ref={scrollRef} className="viewer__scroll" tabIndex={-1}>
      {isPlacing && (
        <div className="viewer__placing-hint" role="status">
          Click anywhere on the document to place your signature — press{' '}
          <kbd>Esc</kbd> to cancel.
        </div>
      )}
      <Document
        file={file}
        onLoadSuccess={handleLoadSuccess}
        onLoadError={onLoadError}
        loading={
          <div className="viewer__status" role="status">
            Loading document…
          </div>
        }
        error={
          <div className="viewer__status viewer__status--error">
            This PDF could not be displayed.
          </div>
        }
      >
        <div className="pdf-pages">
          {Array.from({ length: numPages }, (_, index) => {
            const pageNumber = index + 1;
            return (
              <PdfPage
                key={pageNumber}
                pageNumber={pageNumber}
                pageWidth={pageWidth}
                placements={
                  placementsByPage.get(pageNumber) ?? memoizedEmptyArray
                }
                isPlacing={isPlacing}
                selectedPlacementId={selectedPlacementId}
                onPagePointerDown={handlePagePointerDown}
                onSelectPlacement={onSelectPlacement}
                onChangePlacement={onChangePlacement}
                onDeletePlacement={onDeletePlacement}
                onDuplicatePlacement={onDuplicatePlacement}
              />
            );
          })}
        </div>
      </Document>
    </div>
  );
}

export default memo(PdfViewer);
