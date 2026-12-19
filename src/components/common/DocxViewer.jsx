import React, { useState, useEffect } from 'react';
import JSZip from 'jszip';
import {
  FileText,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ImageIcon,
  X,
  Maximize2
} from '@/icons/pageIcons';
import Button from './Button';

/**
 * Universal DOCX Document Parser & Viewer
 * Parses Word .docx OpenXML files to extract paragraphs, headings, formatted text runs,
 * tables, and all embedded media images (from word/media/ and word/_rels/document.xml.rels).
 */
export const DocxViewer = ({ arrayBuffer, targetUrl, docName = 'Document.docx', onDownload, isCompact = false }) => {
  const [elements, setElements] = useState([]);
  const [mediaImages, setMediaImages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [previewImage, setPreviewImage] = useState(null);

  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);
    setError(null);

    const loadAndParse = async () => {
      try {
        let buffer = arrayBuffer;
        if (!buffer) {
          if (!targetUrl || targetUrl === '#') throw new Error('Document URL unavailable');
          const res = await fetch(targetUrl);
          if (!res.ok) throw new Error(`HTTP error ${res.status}`);
          buffer = await res.arrayBuffer();
        }

        const zip = await JSZip.loadAsync(buffer);

        // 1. Extract image relationships from word/_rels/document.xml.rels
        const relsMap = {};
        const relsFile = zip.file('word/_rels/document.xml.rels');
        if (relsFile) {
          const relsXml = await relsFile.async('string');
          const relMatches = relsXml.matchAll(/<Relationship[^>]+Id="([^"]+)"[^>]+Target="([^"]+)"/g);
          for (const m of relMatches) {
            const relId = m[1];
            const target = m[2];
            if (target && target.includes('media/')) {
              const cleanTarget = target.replace(/^(\.\.\/)+/, '').replace(/^\/?word\//, '');
              relsMap[relId] = cleanTarget;
            }
          }
        }

        // 2. Extract embedded media images as Data URLs
        const mediaMap = {};
        const mediaFiles = Object.keys(zip.files).filter(
          (p) => p.startsWith('word/media/') && !zip.files[p].dir
        );

        for (const mediaPath of mediaFiles) {
          const file = zip.file(mediaPath);
          if (file) {
            const b64 = await file.async('base64');
            const ext = mediaPath.split('.').pop().toLowerCase();
            const mime =
              ext === 'png' ? 'image/png' :
              ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' :
              ext === 'gif' ? 'image/gif' :
              ext === 'webp' ? 'image/webp' :
              ext === 'svg' ? 'image/svg+xml' : 'image/png';
            const dataUrl = `data:${mime};base64,${b64}`;

            mediaMap[mediaPath] = dataUrl;
            mediaMap[mediaPath.replace(/^word\//, '')] = dataUrl;
            const fileName = mediaPath.split('/').pop();
            mediaMap[fileName] = dataUrl;
          }
        }

        // Map rId to resolved Data URLs
        const resolvedRels = {};
        for (const [rId, targetPath] of Object.entries(relsMap)) {
          if (mediaMap[targetPath]) {
            resolvedRels[rId] = mediaMap[targetPath];
          } else {
            const fn = targetPath.split('/').pop();
            if (mediaMap[fn]) {
              resolvedRels[rId] = mediaMap[fn];
            }
          }
        }

        // 3. Parse word/document.xml
        const docXmlFile = zip.file('word/document.xml');
        if (!docXmlFile) {
          throw new Error('Invalid Word document structure: word/document.xml not found');
        }

        const docXml = await docXmlFile.async('string');
        const parser = new DOMParser();
        const docDom = parser.parseFromString(docXml, 'text/xml');
        const body = docDom.getElementsByTagName('w:body')[0] || docDom.getElementsByTagName('body')[0];

        const parsedElements = [];
        const usedImageUrls = new Set();

        if (body) {
          const childNodes = Array.from(body.childNodes);
          for (const node of childNodes) {
            const localTag = node.localName || node.nodeName.split(':').pop();

            if (localTag === 'p') {
              // Paragraph element
              const pStyleElem =
                node.getElementsByTagName('w:pStyle')[0] ||
                node.getElementsByTagName('pStyle')[0];
              const styleVal =
                pStyleElem?.getAttribute('w:val') ||
                pStyleElem?.getAttribute('val') ||
                '';

              // Check for images embedded in this paragraph
              const blips = Array.from(
                node.getElementsByTagName('a:blip') ||
                node.getElementsByTagName('blip') ||
                []
              );
              const pImages = [];
              for (const blip of blips) {
                const embedId =
                  blip.getAttribute('r:embed') ||
                  blip.getAttribute('embed') ||
                  '';
                if (embedId && resolvedRels[embedId]) {
                  const url = resolvedRels[embedId];
                  pImages.push(url);
                  usedImageUrls.add(url);
                }
              }

              // Also check for v:imagedata (legacy shapes)
              const imagedatas = Array.from(
                node.getElementsByTagName('v:imagedata') ||
                node.getElementsByTagName('imagedata') ||
                []
              );
              for (const imgData of imagedatas) {
                const rId =
                  imgData.getAttribute('r:id') ||
                  imgData.getAttribute('id') ||
                  '';
                if (rId && resolvedRels[rId]) {
                  const url = resolvedRels[rId];
                  pImages.push(url);
                  usedImageUrls.add(url);
                }
              }

              // Extract text runs with formatting
              const runs = Array.from(
                node.getElementsByTagName('w:r') ||
                node.getElementsByTagName('r') ||
                []
              );
              const textRuns = [];

              for (const r of runs) {
                const tNodes = Array.from(
                  r.getElementsByTagName('w:t') ||
                  r.getElementsByTagName('t') ||
                  []
                );
                const runText = tNodes.map((t) => t.textContent).join('');
                if (runText) {
                  const isBold = Boolean(
                    r.getElementsByTagName('w:b')[0] ||
                    r.getElementsByTagName('b')[0]
                  );
                  const isItalic = Boolean(
                    r.getElementsByTagName('w:i')[0] ||
                    r.getElementsByTagName('i')[0]
                  );
                  const isUnderline = Boolean(
                    r.getElementsByTagName('w:u')[0] ||
                    r.getElementsByTagName('u')[0]
                  );
                  textRuns.push({
                    text: runText,
                    bold: isBold,
                    italic: isItalic,
                    underline: isUnderline,
                  });
                }
              }

              const plainText = textRuns.map((r) => r.text).join('').trim();

              if (plainText || pImages.length > 0) {
                parsedElements.push({
                  type: 'paragraph',
                  style: styleVal,
                  text: plainText,
                  runs: textRuns,
                  images: pImages,
                });
              }
            } else if (localTag === 'tbl') {
              // Table element
              const trs = Array.from(
                node.getElementsByTagName('w:tr') ||
                node.getElementsByTagName('tr') ||
                []
              );
              const rows = [];
              for (const tr of trs) {
                const tcs = Array.from(
                  tr.getElementsByTagName('w:tc') ||
                  tr.getElementsByTagName('tc') ||
                  []
                );
                const rowCells = tcs.map((tc) => {
                  const ts = Array.from(
                    tc.getElementsByTagName('w:t') ||
                    tc.getElementsByTagName('t') ||
                    []
                  );
                  return ts.map((t) => t.textContent).join('').trim();
                });
                rows.push(rowCells);
              }
              if (rows.length > 0) {
                parsedElements.push({ type: 'table', rows });
              }
            }
          }
        }

        // Unplaced images from word/media (if any weren't referenced by rId)
        const unplaced = Object.values(mediaMap).filter(
          (imgUrl, idx, arr) => !usedImageUrls.has(imgUrl) && arr.indexOf(imgUrl) === idx
        );

        if (!isCancelled) {
          setElements(parsedElements);
          setMediaImages(unplaced);
          setIsLoading(false);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Docx viewer error:', err);
          setError(err.message || 'Failed to parse Word document.');
          setIsLoading(false);
        }
      }
    };

    loadAndParse();
    return () => {
      isCancelled = true;
    };
  }, [arrayBuffer, targetUrl]);

  const handleZoomIn = () => setZoomLevel((z) => Math.min(z + 15, 160));
  const handleZoomOut = () => setZoomLevel((z) => Math.max(z - 15, 70));
  const handleResetZoom = () => setZoomLevel(100);

  if (isLoading) {
    return (
      <div className="py-16 text-center text-slate-400 space-y-3">
        <FileText className="w-10 h-10 animate-pulse mx-auto text-primary-500" />
        <p className="text-xs font-semibold">Reading and rendering Word document content...</p>
      </div>
    );
  }

  if (error || (elements.length === 0 && mediaImages.length === 0)) {
    return (
      <div className="p-8 text-center bg-slate-900 text-slate-200 rounded-2xl space-y-4 border border-slate-800">
        <FileText className="w-10 h-10 mx-auto text-amber-400" />
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="text-sm font-medium text-white">{docName}</h3>
          <p className="text-xs text-slate-400">
            {error ? `Preview notice: ${error}` : 'Unable to preview this document.'}
          </p>
        </div>
        {onDownload && (
          <div className="pt-2">
            <Button variant="primary" size="sm" icon={Download} onClick={onDownload}>
              Download Document File
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full space-y-3">
      {/* Top Controls Toolbar */}
      <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-800/90 border border-slate-700/80 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400 shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-slate-200 truncate block text-xs" title={docName}>
              {docName}
            </span>
            <span className="text-[10px] text-slate-400">
              Word Document • {elements.length} paragraphs • {elements.filter((e) => e.images?.length).length + mediaImages.length} images
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Zoom controls */}
          <div className="flex items-center bg-slate-900/80 border border-slate-700 rounded-lg p-0.5 text-slate-300">
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-1 hover:text-white hover:bg-slate-800 rounded transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-mono font-medium">{zoomLevel}%</span>
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-1 hover:text-white hover:bg-slate-800 rounded transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {zoomLevel !== 100 && (
              <button
                type="button"
                onClick={handleResetZoom}
                className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors ml-0.5"
                title="Reset Zoom"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>

          {onDownload && (
            <Button variant="primary" size="sm" icon={Download} onClick={onDownload}>
              Download File
            </Button>
          )}
        </div>
      </div>

      {/* Main Document Paper Reading Canvas */}
      <div className="flex-1 overflow-auto max-h-[580px] p-2 sm:p-4 bg-slate-950/60 rounded-2xl border border-slate-800/80">
        <div
          style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
          className="transition-transform duration-150 ease-out max-w-3xl mx-auto"
        >
          <div className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-2xl p-6 sm:p-12 shadow-2xl border border-slate-200/80 dark:border-slate-800 space-y-4">
            {elements.map((elem, idx) => {
              if (elem.type === 'paragraph') {
                const isHeading1 =
                  elem.style?.toLowerCase().includes('heading1') ||
                  elem.style?.toLowerCase().includes('title') ||
                  (idx === 0 && elem.text.length < 80);
                const isHeading2 =
                  elem.style?.toLowerCase().includes('heading2') ||
                  elem.style?.toLowerCase().includes('heading3') ||
                  (elem.text.length < 60 && /^((METHOD|STEP|\d+\.)|[A-Z\s]{4,}:)/i.test(elem.text));
                const isStep = /^(STEP\s*\d+|Method\s*\d+)/i.test(elem.text);

                return (
                  <div key={idx} className="space-y-3">
                    {/* Render Text Content */}
                    {elem.text && (
                      isHeading1 ? (
                        <h1 className="text-xl sm:text-2xl font-medium text-slate-950 dark:text-white tracking-tight pb-2 border-b border-slate-200 dark:border-slate-800 mt-6 mb-3">
                          {elem.text}
                        </h1>
                      ) : isHeading2 ? (
                        <h2 className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100 mt-5 mb-2 flex items-center gap-2">
                          {elem.text}
                        </h2>
                      ) : isStep ? (
                        <div className="p-2.5 rounded-xl bg-primary-50 dark:bg-primary-950/40 border border-primary-200/60 dark:border-primary-900/60 text-xs font-semibold text-primary-900 dark:text-primary-200">
                          {elem.text}
                        </div>
                      ) : (
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed break-words">
                          {elem.runs && elem.runs.length > 0 ? (
                            elem.runs.map((r, rIdx) => (
                              <span
                                key={rIdx}
                                className={`
                                  ${r.bold ? 'font-bold text-slate-900 dark:text-white' : ''}
                                  ${r.italic ? 'italic' : ''}
                                  ${r.underline ? 'underline underline-offset-2' : ''}
                                `}
                              >
                                {r.text}
                              </span>
                            ))
                          ) : (
                            elem.text
                          )}
                        </p>
                      )
                    )}

                    {/* Render Embedded Images in this Paragraph */}
                    {elem.images && elem.images.length > 0 && (
                      <div className="my-4 space-y-3">
                        {elem.images.map((imgUrl, imgIdx) => (
                          <div
                            key={imgIdx}
                            className="group relative rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950/50 p-2 overflow-hidden shadow-xs hover:shadow-md transition-shadow"
                          >
                            <img
                              src={imgUrl}
                              alt={`Document illustration ${idx + 1}-${imgIdx + 1}`}
                              className="max-h-[460px] w-auto mx-auto object-contain rounded-lg cursor-pointer transition-transform group-hover:scale-[1.01]"
                              onClick={() => setPreviewImage(imgUrl)}
                              loading="lazy"
                            />
                            <button
                              type="button"
                              onClick={() => setPreviewImage(imgUrl)}
                              className="absolute bottom-3 right-3 px-2 py-1 rounded-md bg-slate-900/80 text-white text-[10px] font-semibold flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs shadow-md"
                            >
                              <Maximize2 className="w-3 h-3" /> View Full Image
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              } else if (elem.type === 'table') {
                return (
                  <div key={idx} className="my-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
                    <table className="w-full text-left text-xs border-collapse">
                      <tbody>
                        {elem.rows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className={
                              rIdx === 0
                                ? 'bg-slate-100 dark:bg-slate-800/80 font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700'
                                : 'border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                            }
                          >
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="p-2.5 border-r border-slate-100 dark:border-slate-800/50 last:border-r-0">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              }
              return null;
            })}

            {/* Any remaining unlinked document media */}
            {mediaImages.length > 0 && (
              <div className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-primary-500" />
                  Additional Document Media & Screenshots ({mediaImages.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {mediaImages.map((imgUrl, iIdx) => (
                    <div
                      key={iIdx}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-2 bg-slate-50 dark:bg-slate-950/40 group relative overflow-hidden"
                    >
                      <img
                        src={imgUrl}
                        alt={`Attachment ${iIdx + 1}`}
                        className="max-h-48 w-full object-contain rounded-lg cursor-pointer"
                        onClick={() => setPreviewImage(imgUrl)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full-Screen Image Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-5xl w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-3 flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-cyan-400" /> Full Document Image
              </span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[80vh] overflow-auto flex items-center justify-center w-full p-2">
              <img
                src={previewImage}
                alt="Full View"
                className="max-h-[75vh] max-w-full object-contain rounded-lg shadow-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocxViewer;
