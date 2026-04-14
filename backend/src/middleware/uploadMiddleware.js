'use strict';

const multer = require('multer');
const sharp  = require('sharp');
const path   = require('path');
const fs     = require('fs');
const { v4: uuidv4 } = require('uuid');

const UPLOAD_DIR  = path.join(__dirname, '../../../frontend/public/uploads');
const MAX_SIZE_MB = 10;           // multer accepte jusqu'à 10 Mo en entrée
const OUTPUT_MAX_PX = 1800;       // largeur/hauteur max après compression
const OUTPUT_QUALITY = 82;        // qualité JPEG/WebP (%)
const TARGET_MAX_BYTES = 1.5 * 1024 * 1024; // 1,5 Mo cible sortie

// Assure que le dossier existe
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Multer en mémoire (on compresse avant d'écrire sur disque)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format non supporté. Utilisez JPG, PNG ou WebP.'));
    }
  }
});

/**
 * Compress + resize + save to disk.
 * Returns the public URL path (e.g. "/uploads/abc123.jpg").
 */
async function processAndSave(buffer, originalName) {
  const ext      = '.jpg';
  const filename = `${uuidv4()}${ext}`;
  const outPath  = path.join(UPLOAD_DIR, filename);

  const img = sharp(buffer).rotate(); // auto-rotate from EXIF

  const meta = await img.metadata();
  const needsResize = meta.width > OUTPUT_MAX_PX || meta.height > OUTPUT_MAX_PX;

  let pipeline = img;
  if (needsResize) {
    pipeline = pipeline.resize(OUTPUT_MAX_PX, OUTPUT_MAX_PX, {
      fit: 'inside',
      withoutEnlargement: true
    });
  }

  pipeline = pipeline.jpeg({ quality: OUTPUT_QUALITY, progressive: true, mozjpeg: true });

  const processed = await pipeline.toBuffer();

  // Si encore trop lourd, on recompresse avec qualité réduite
  let final = processed;
  if (processed.length > TARGET_MAX_BYTES) {
    const reducedQuality = Math.max(55, Math.round(OUTPUT_QUALITY * (TARGET_MAX_BYTES / processed.length)));
    final = await sharp(processed)
      .jpeg({ quality: reducedQuality, progressive: true, mozjpeg: true })
      .toBuffer();
  }

  fs.writeFileSync(outPath, final);

  return `/uploads/${filename}`;
}

/**
 * Express middleware: POST /api/admin/upload
 * Field name: "image"
 */
async function handleUpload(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: 'Aucun fichier reçu.' });
  }

  try {
    const url = await processAndSave(req.file.buffer, req.file.originalname);
    const sizeKb = Math.round(req.file.size / 1024);

    return res.status(201).json({
      success: true,
      url,
      originalSize: sizeKb,
      message: `Image uploadée et compressée (${sizeKb} Ko → ${Math.round(fs.statSync(path.join(UPLOAD_DIR, path.basename(url))).size / 1024)} Ko)`
    });
  } catch (err) {
    return res.status(500).json({ error: 'Erreur de traitement de l\'image.', message: err.message });
  }
}

module.exports = {
  uploadSingle: upload.single('image'),
  handleUpload
};
