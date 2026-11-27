import { useEffect, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { getExtensionFromMime, validateImageFile } from '../../utils/validation.js';
import { slugify } from '../../utils/slugify.js';

export default function ImageUploader({
  section,
  itemId,
  titleHint,
  currentImagePath,
  pendingImage,
  onSelectImage,
  onClearImage,
}) {
  const [error, setError] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(pendingImage?.previewUrl || currentImagePath || '');

  useEffect(() => {
    if (pendingImage?.previewUrl) {
      setPreviewUrl(pendingImage.previewUrl);
    } else if (currentImagePath) {
      setPreviewUrl(currentImagePath);
    } else {
      setPreviewUrl('');
    }
  }, [pendingImage, currentImagePath]);

  useEffect(() => {
    return () => {
      if (pendingImage?.previewUrl && pendingImage.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(pendingImage.previewUrl);
      }
    };
  }, [pendingImage]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const check = validateImageFile(file);
    if (!check.valid) {
      setError(check.error);
      e.target.value = '';
      return;
    }

    setError(null);
    const ext = getExtensionFromMime(file.type);
    const baseSlug = slugify(titleHint || itemId || 'image').slice(0, 32);
    const safePrefix = String(itemId || 'item').toLowerCase().replace(/[^a-z0-9-]/g, '');
    const filename = `${safePrefix}-${baseSlug}.${ext}`.slice(0, 68);
    const targetPath = `/images/${section}/${filename}`;

    const objectUrl = URL.createObjectURL(file);
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      onSelectImage(targetPath, {
        base64,
        mimeType: file.type,
        filename,
        previewUrl: objectUrl,
      });
    };
    reader.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setError('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="form-field">
      <label htmlFor="image-upload-input">Thumbnail Image (Optional · JPEG, PNG, WebP, GIF · Max 2 MB)</label>
      <div className="upload-box">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          <label htmlFor="image-upload-input" className="btn btn-secondary btn-sm" style={{ marginBottom: 0 }}>
            <ImagePlus size={15} aria-hidden="true" />
            Choose Image
          </label>
          <input
            id="image-upload-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            className="sr-only"
          />
          {previewUrl && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setError(null);
                onClearImage();
              }}
            >
              <Trash2 size={14} aria-hidden="true" />
              Remove
            </button>
          )}
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        {previewUrl && (
          <div className="upload-preview">
            <img src={previewUrl} alt="Selected thumbnail preview" />
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
              <div><strong>Path:</strong> {pendingImage ? `/images/${section}/${pendingImage.filename}` : currentImagePath}</div>
              {pendingImage && <div style={{ color: 'var(--status-draft)' }}>Staged for atomic commit</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
