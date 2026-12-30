/* --------------------------------------------------------------------------
   HEIC/HEIF photo conversion before upload.

   iPhone photos are often HEIC/HEIF files. Most browsers cannot show them and
   the public website should not serve them. This script watches the admin
   file inputs. When a HEIC/HEIF file is selected, it converts the photo to a
   JPG in the browser (local WebAssembly, no network request for the photo),
   replaces the file input value with the JPG, and lets Decap CMS upload the
   JPG. The original HEIC file is never uploaded.

   The converter script is loaded from ./vendor/heic-to-1.6.7.js only when a
   HEIC/HEIF file is selected. The maximum size is read from the CMS config
   (max_file_size, 5 MB by default) and applies to the converted JPG.
   -------------------------------------------------------------------------- */
(function () {
  'use strict';

  var HEIC_NAME = /\.(?:heic|heif)$/i;
  var HEIC_MIME = /^image\/hei[cf]/i;
  var DEFAULT_MAX_SIZE = 5242880;
  var VENDOR_SCRIPT = './vendor/heic-to-1.6.7.js';

  var bypassInputs = new WeakSet();
  var converterPromise = null;
  var statusElement = null;
  var statusTimer = null;

  function isHeicFile(file) {
    return !!file && (HEIC_NAME.test(file.name || '') || HEIC_MIME.test(file.type || ''));
  }

  function getMaxSize() {
    var configured = Number(window.__CMS_MAX_FILE_SIZE__);
    return configured > 0 ? configured : DEFAULT_MAX_SIZE;
  }

  function formatSize(bytes) {
    if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '') + ' MB';
  }

  function showStatus(message, tone, sticky) {
    if (!statusElement) {
      statusElement = document.createElement('div');
      statusElement.setAttribute('role', 'status');
      statusElement.style.cssText =
        'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;' +
        'max-width:min(680px,calc(100vw - 32px));padding:14px 18px;border-radius:8px;' +
        'font:14px/1.5 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.22);' +
        'border:1px solid transparent;';
      document.body.appendChild(statusElement);
    }
    var colors = {
      info: { background: '#eef4ff', color: '#1f3a5f', border: '#b8cdf0' },
      success: { background: '#edf8f0', color: '#1d4d2b', border: '#b7dfc2' },
      error: { background: '#fdeeee', color: '#7a1f1f', border: '#efb9b9' },
    };
    var palette = colors[tone] || colors.info;
    statusElement.setAttribute('role', tone === 'error' ? 'alert' : 'status');
    statusElement.style.background = palette.background;
    statusElement.style.color = palette.color;
    statusElement.style.borderColor = palette.border;
    statusElement.textContent = message;
    statusElement.style.display = 'block';

    if (statusTimer) {
      window.clearTimeout(statusTimer);
      statusTimer = null;
    }
    if (!sticky) {
      statusTimer = window.setTimeout(function () {
        if (statusElement) statusElement.style.display = 'none';
      }, tone === 'error' ? 15000 : 8000);
    }
  }

  function loadConverter() {
    if (window.HeicTo) return Promise.resolve(window.HeicTo);
    if (converterPromise) return converterPromise;
    converterPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = new URL(VENDOR_SCRIPT, window.location.href).toString();
      script.async = true;
      script.onload = function () {
        if (window.HeicTo) {
          resolve(window.HeicTo);
        } else {
          converterPromise = null;
          reject(new Error('The HEIC converter did not start.'));
        }
      };
      script.onerror = function () {
        converterPromise = null;
        reject(new Error('The HEIC converter file could not be loaded.'));
      };
      document.head.appendChild(script);
    });
    return converterPromise;
  }

  function canvasToJpeg(canvas, quality) {
    return new Promise(function (resolve) {
      canvas.toBlob(resolve, 'image/jpeg', quality);
    });
  }

  /* Re-encode an oversized JPG with lower quality and smaller dimensions. */
  async function fitUnderLimit(jpegBlob, maxSize) {
    if (jpegBlob.size <= maxSize) return jpegBlob;

    var bitmap;
    try {
      bitmap = await window.createImageBitmap(jpegBlob);
    } catch (error) {
      return jpegBlob;
    }

    var width = bitmap.width;
    var height = bitmap.height;
    var canvas = document.createElement('canvas');
    var context = canvas.getContext('2d');
    if (!context) {
      if (bitmap.close) bitmap.close();
      return jpegBlob;
    }

    var best = jpegBlob;
    var steps = [
      { scale: 1, qualities: [0.78, 0.66, 0.55] },
      { scale: 0.72, qualities: [0.72, 0.6, 0.5] },
      { scale: 0.5, qualities: [0.65, 0.52, 0.42] },
    ];

    try {
      for (var s = 0; s < steps.length; s += 1) {
        var targetWidth = Math.max(1, Math.round(width * steps[s].scale));
        var targetHeight = Math.max(1, Math.round(height * steps[s].scale));
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        for (var q = 0; q < steps[s].qualities.length; q += 1) {
          context.fillStyle = '#ffffff';
          context.fillRect(0, 0, targetWidth, targetHeight);
          context.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
          var blob = await canvasToJpeg(canvas, steps[s].qualities[q]);
          if (!blob) continue;
          if (blob.size <= maxSize) return blob;
          if (blob.size < best.size) best = blob;
        }
      }
    } finally {
      if (bitmap.close) bitmap.close();
    }
    return best;
  }

  function toJpegName(name) {
    var base = String(name || 'photo');
    if (HEIC_NAME.test(base)) return base.replace(HEIC_NAME, '') + '.jpg';
    var dot = base.lastIndexOf('.');
    if (dot > 0) return base.slice(0, dot) + '.jpg';
    return base + '.jpg';
  }

  async function convertAndReplace(input, originalFile) {
    var maxSize = getMaxSize();
    showStatus(
      'Converting ' + originalFile.name + ' from HEIC to JPG. Please wait. The HEIC file will not be uploaded.',
      'info',
      true,
    );
    try {
      var convert = await loadConverter();
      var jpegBlob = await convert({
        blob: originalFile,
        type: 'image/jpeg',
        quality: 0.86,
      });
      if (!jpegBlob || !jpegBlob.size) {
        throw new Error('The HEIC photo could not be read.');
      }
      jpegBlob = await fitUnderLimit(jpegBlob, maxSize);
      if (jpegBlob.size > maxSize) {
        throw new Error(
          'The converted JPG is still larger than the ' +
            formatSize(maxSize) +
            ' upload limit. Use a smaller photo or a JPG copy.',
        );
      }
      var jpegName = toJpegName(originalFile.name);
      var jpegFile = new File([jpegBlob], jpegName, {
        type: 'image/jpeg',
        lastModified: Date.now(),
      });
      var transfer = new DataTransfer();
      transfer.items.add(jpegFile);
      input.files = transfer.files;
      bypassInputs.add(input);
      input.dispatchEvent(new Event('change', { bubbles: true }));
      showStatus(
        'Converted ' +
          originalFile.name +
          ' to ' +
          jpegName +
          ' (' +
          formatSize(jpegFile.size) +
          '). The JPG will be uploaded. The HEIC file is not uploaded.',
        'success',
        false,
      );
    } catch (error) {
      input.value = '';
      var detail = error && error.message ? ' ' + error.message : '';
      showStatus(
        'Could not convert ' +
          originalFile.name +
          ' to JPG.' +
          detail +
          ' Upload a JPG, PNG, or WebP copy instead. The HEIC file was not uploaded.',
        'error',
        false,
      );
    }
  }

  /* Capture phase runs before React/Decap sees the change event. */
  document.addEventListener(
    'change',
    function (event) {
      var input = event.target;
      if (!input || input.tagName !== 'INPUT' || input.type !== 'file') return;
      if (bypassInputs.has(input)) {
        bypassInputs.delete(input);
        return;
      }
      var files = input.files;
      if (!files || !files.length) return;
      var file = files[0];
      if (!isHeicFile(file)) return;

      event.stopPropagation();
      event.stopImmediatePropagation();
      input.value = '';
      convertAndReplace(input, file);
    },
    true,
  );
})();
