import React, { useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  FileText,
  Image as ImageIcon,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { formatFileSize } from '../utils/formatters';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/pdf',
]);
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.pdf'];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

function isValidInvoiceFile(file) {
  if (!file) return { valid: false, error: 'No file selected.' };

  const lowerName = (file.name || '').toLowerCase();
  const hasAllowedExtension = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const hasAllowedMime = file.type ? ALLOWED_MIME_TYPES.has(file.type.toLowerCase()) : false;

  if (!hasAllowedExtension && !hasAllowedMime) {
    return {
      valid: false,
      error: `Unsupported file format "${file.name}". Please upload a JPG, JPEG, PNG, or PDF file.`,
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected file is empty (0 bytes). Please choose a valid invoice file.',
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size (${formatFileSize(file.size)}) exceeds the 10 MB limit.`,
    };
  }

  return { valid: true, error: null };
}

function isPdfFile(file) {
  if (!file) return false;
  return (
    file.type === 'application/pdf' ||
    (file.name && file.name.toLowerCase().endsWith('.pdf'))
  );
}

export default function InvoiceUploader({ file, onFileChange, error, disabled }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return undefined;
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const handleSelectedFile = (candidateFile) => {
    if (!candidateFile) return;
    const validation = isValidInvoiceFile(candidateFile);
    if (!validation.valid) {
      setLocalError(validation.error);
      return;
    }
    setLocalError('');
    onFileChange(candidateFile);
  };

  const handleInputChange = (e) => {
    const selected = e.target.files && e.target.files[0];
    if (selected) {
      handleSelectedFile(selected);
    }
    // Reset input value so selecting the same file again after removal works
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const droppedFile = e.dataTransfer.files && e.dataTransfer.files[0];
    if (droppedFile) {
      handleSelectedFile(droppedFile);
    }
  };

  const handleRemove = () => {
    setLocalError('');
    onFileChange(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const openFilePicker = () => {
    if (!disabled && inputRef.current) {
      inputRef.current.click();
    }
  };

  const displayError = localError || error;
  const pdf = isPdfFile(file);

  return (
    <div className="uploader-wrapper">
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
        onChange={handleInputChange}
        className="sr-only"
        disabled={disabled}
        aria-label="Upload original invoice file"
      />

      {!file ? (
        <div
          role="button"
          tabIndex={0}
          onClick={openFilePicker}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openFilePicker();
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`dropzone ${isDragging ? 'dropzone--active' : ''} ${
            displayError ? 'dropzone--error' : ''
          }`}
        >
          <div className="dropzone__icon">
            <UploadCloud size={26} />
          </div>
          <div className="dropzone__title">
            Drag &amp; drop original invoice here, or{' '}
            <span className="dropzone__browse">browse computer</span>
          </div>
          <p className="dropzone__hint">
            Supports JPG, JPEG, PNG, and PDF up to 10 MB. Stored unmodified in browser IndexedDB.
          </p>
        </div>
      ) : (
        <div className="uploaded-card">
          <div className="uploaded-card__header">
            <div className="uploaded-card__file-info">
              <div className="uploaded-card__badge">
                {pdf ? <FileText size={20} /> : <ImageIcon size={20} />}
              </div>
              <div className="uploaded-card__meta">
                <div className="uploaded-card__name" title={file.name}>
                  {file.name}
                </div>
                <div className="uploaded-card__sub">
                  <span>{formatFileSize(file.size)}</span>
                  <span>•</span>
                  <span>{pdf ? 'PDF Document' : 'Image File'}</span>
                  <span className="uploaded-card__ready">
                    <CheckCircle2 size={13} /> Ready for IndexedDB
                  </span>
                </div>
              </div>
            </div>

            <div className="uploaded-card__actions">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={openFilePicker}
                disabled={disabled}
              >
                <RefreshCw size={14} />
                Replace
              </button>
              <button
                type="button"
                className="btn btn--ghost-danger btn--sm"
                onClick={handleRemove}
                disabled={disabled}
                aria-label="Remove uploaded invoice"
              >
                <X size={14} />
                Remove
              </button>
            </div>
          </div>

          {previewUrl && (
            <div className="uploaded-card__preview">
              {pdf ? (
                <iframe
                  src={previewUrl}
                  title={`Invoice PDF preview: ${file.name}`}
                  className="uploaded-card__pdf-frame"
                />
              ) : (
                <img
                  src={previewUrl}
                  alt={`Invoice preview: ${file.name}`}
                  className="uploaded-card__img"
                />
              )}
            </div>
          )}
        </div>
      )}

      {displayError && (
        <div className="field-error" role="alert">
          <AlertCircle size={14} />
          <span>{displayError}</span>
        </div>
      )}
    </div>
  );
}
