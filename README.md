# PDF Signer

A privacy-first web application for signing PDF documents entirely in the browser.
Upload a PDF, draw one or more signatures, place them anywhere on any page, and
download the signed result — **no server, no database, no uploads, no storage**.
Everything happens in browser memory; refreshing the page discards the document.

## Overview

PDF Signer is a single-page React application served as static files by Nginx.
There is intentionally **no backend**: the PDF is rendered client-side with
[pdf.js](https://mozilla.github.io/pdf.js/), signatures are drawn onto an HTML
canvas, and the final document is assembled in the browser with
[pdf-lib](https://pdf-lib.js.org/). The original pages are never re-rasterized —
vector content is preserved and only transparent PNG signatures are embedded on top.

## Features

- **Upload** a PDF via drag & drop or file picker (PDF files only)
- **Multi-page viewing** with smooth scrolling and lazy page rendering
- **Draw signatures** with mouse or touch in a modal signature pad
- **Signature library** — create and keep any number of signatures in the sidebar
- **Click to place** a selected signature anywhere on any page
- **Drag, resize (aspect-ratio locked), duplicate, and delete** each placed signature
- **Export** to `signed-document.pdf` with original quality preserved
- **Friendly error handling** for invalid files, corrupted PDFs, empty signatures, and export failures
- **Accessible**: labelled buttons, keyboard navigation, ARIA roles, focus trapping in the modal
- **Private by design**: no cookies, no persistence, no network calls with your document

## Installation

Requirements: Node.js 20+ (for local development) or Docker.

```bash
git clone <repository-url>
cd pdf-signer
npm install
```

## Running Locally

```bash
npm run dev
```

Open the printed URL (default `http://localhost:5173`).

To preview a production build locally:

```bash
npm run build
npm run preview
```

## Docker Usage

The entire application runs inside Docker and is served by Nginx:

```bash
docker compose up --build
```

Then open **http://localhost:8080** — no additional configuration required.

To stop:

```bash
docker compose down
```

## Build Process

The [Dockerfile](Dockerfile) uses a multi-stage build:

1. **Stage 1 (`node:20-alpine`)** — installs dependencies with `npm ci` and runs
   `npm run build`, producing the static bundle in `dist/`.
2. **Stage 2 (`nginx:alpine`)** — copies `dist/` into the Nginx web root along
   with a custom [nginx.conf](docker/nginx.conf) providing SPA routing
   (`try_files … /index.html`), gzip compression, long-lived caching for hashed
   assets, and correct MIME types (including `.mjs` for the pdf.js worker).

The final image contains only static files and Nginx — no Node.js runtime.

## Libraries Used

| Library | Purpose |
| --- | --- |
| [react](https://react.dev/) / react-dom | UI framework |
| [vite](https://vitejs.dev/) | Build tooling and dev server |
| [react-pdf](https://github.com/wojtekmaj/react-pdf) + [pdfjs-dist](https://mozilla.github.io/pdf.js/) | In-browser PDF rendering |
| [pdf-lib](https://pdf-lib.js.org/) | Embedding signature PNGs into the exported PDF |
| [react-signature-canvas](https://github.com/agilgur5/react-signature-canvas) | Mouse/touch signature drawing |
| [react-rnd](https://github.com/bokuweb/react-rnd) | Drag + resize of placed signatures |
| [uuid](https://github.com/uuidjs/uuid) | Stable ids for signatures and placements |

## Project Structure

```
pdf-signer/
├── docker/
│   └── nginx.conf              # SPA routing, gzip, caching, MIME types
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── UploadArea.jsx      # Drag & drop / click-to-browse upload zone
│   │   ├── PdfViewer.jsx       # Scrollable, lazily rendered pages + overlays
│   │   ├── SignaturePad.jsx    # Modal with drawable signature canvas
│   │   ├── Toolbar.jsx         # Upload / Create Signature / Download actions
│   │   ├── SignatureLibrary.jsx# Sidebar listing all created signatures
│   │   ├── DraggableSignature.jsx # One placed instance (drag/resize/dup/del)
│   │   └── ErrorBanner.jsx     # Dismissible friendly error messages
│   ├── hooks/
│   │   ├── useOnScreen.js      # IntersectionObserver hook for lazy pages
│   │   └── useFocusTrap.js     # Modal focus management + Escape handling
│   ├── utils/
│   │   ├── pdf.js              # File validation, pdf-lib export, download
│   │   └── signature.js        # Canvas trimming to transparent PNG
│   ├── App.jsx                 # Application state and composition
│   ├── main.jsx                # Entry point
│   └── styles.css              # Global styles
├── Dockerfile                  # Multi-stage build (Node → Nginx)
├── docker-compose.yml          # Single service on port 8080
├── package.json
├── vite.config.js
└── README.md
```

### How placement coordinates work

Each placed signature stores `{ page, x, y, w, h, image }` where `x/y/w/h` are
**fractions of the page size** (origin top-left). This makes placements
independent of the on-screen zoom level. On export, coordinates are scaled to
the real PDF page dimensions and the Y axis is flipped for pdf-lib's
bottom-left origin.

## Future Improvements

- Typed and uploaded-image signatures in addition to drawn ones
- Page thumbnails / jump-to-page navigation
- Zoom controls for the viewer
- Rotated-page support for signature placement
- Optional local persistence of the signature library (e.g. IndexedDB, opt-in)
- Date/text/initials annotation fields
- Cryptographic (certificate-based) digital signatures
- CJK font/cMap assets bundled for rendering exotic PDFs
