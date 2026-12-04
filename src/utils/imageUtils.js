/**
 * Image processing and compression utility for user avatars and profile photos.
 * Automatically accepts JPG, PNG, WebP, GIF up to 10 MB and compresses
 * to high-quality lightweight JPEG (~20-40 KB) suitable for fast avatar loading.
 */

export const processAndCompressImage = (file, options = {}) => {
  const {
    maxWidth = 512,
    maxHeight = 512,
    quality = 0.85,
    maxInputSizeMb = 10,
  } = options;

  return new Promise((resolve, reject) => {
    if (!file) {
      return reject(new Error('No file provided'));
    }

    // Check if file is an image
    const isImage = file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp)$/i.test(file.name);
    if (!isImage) {
      return reject(new Error('Please select a valid image file (JPG, PNG, WebP).'));
    }

    // Max upload size 10 MB limit check
    if (file.size > maxInputSizeMb * 1024 * 1024) {
      return reject(new Error(`File size is too large. Please select an image under ${maxInputSizeMb} MB.`));
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read selected image file.'));
    reader.onload = (e) => {
      const rawDataUrl = e.target?.result;
      if (!rawDataUrl) {
        return reject(new Error('Empty image content.'));
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Unable to decode image file.'));
      img.onload = () => {
        try {
          let { width, height } = img;
          if (width > maxWidth || height > maxHeight) {
            if (width > height) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            } else {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }

          // Fill white background for transparent PNGs
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);

          // Export as JPEG with optimal compression
          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve(compressed);
        } catch {
          // If canvas operations fail, resolve with raw data URL
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
};
