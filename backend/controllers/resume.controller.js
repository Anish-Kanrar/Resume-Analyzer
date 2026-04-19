/**
 * Resume Controller
 * Handles PDF upload and text extraction
 */

const pdfParse = require('pdf-parse');
const { asyncHandler, AppError } = require('../middleware/error.middleware');

/**
 * POST /api/resumes/upload
 * Upload a PDF resume and extract text
 */
const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Please upload a PDF resume.', 400);

  try {
    // Parse PDF buffer
    const data = await pdfParse(req.file.buffer, {
      // Options to improve text extraction
      normalizeWhitespace: true,
    });

    const rawText = data.text;

    if (!rawText || rawText.trim().length < 50) {
      throw new AppError('Could not extract text from this PDF. Please ensure the PDF is not scanned/image-based.', 422);
    }

    // Clean and normalize the extracted text
    const cleanedText = rawText
      .replace(/\n{3,}/g, '\n\n')   // Collapse excessive newlines
      .replace(/[ \t]+/g, ' ')       // Normalize spaces
      .trim();

    const wordCount = cleanedText.split(/\s+/).length;

    res.status(200).json({
      message: 'Resume uploaded and parsed successfully.',
      fileName: req.file.originalname,
      fileSize: req.file.size,
      pageCount: data.numpages,
      wordCount,
      text: cleanedText,
    });
  } catch (err) {
    if (err.isOperational) throw err;
    throw new AppError('Failed to parse the PDF. Please try a different file.', 422);
  }
});

module.exports = { uploadResume };
