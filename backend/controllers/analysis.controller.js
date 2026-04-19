/**
 * Analysis Controller
 * Core ATS analysis, scoring, and history management
 */

const Joi = require('joi');
const Analysis = require('../models/analysis.model');
const User = require('../models/user.model');
const { calculateATSScore } = require('../utils/atsScorer');
const { asyncHandler, AppError } = require('../middleware/error.middleware');

// ─── Validation ───────────────────────────────────────────────────────────────

const analysisSchema = Joi.object({
  resumeText: Joi.string().min(100).max(50000).required(),
  resumeFileName: Joi.string().max(255).required(),
  jobDescription: Joi.string().min(50).max(20000).required(),
  jobTitle: Joi.string().max(100).optional().allow(''),
});

// ─── Helper: Get AI Summary ───────────────────────────────────────────────────

const getAISummary = async (atsScore, matchedKeywords, weaknesses, suggestions) => {
  try {
    const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
    if (!ANTHROPIC_API_KEY) return null;

    const prompt = `You are an expert resume coach. Provide a 2-3 sentence professional summary for a candidate whose resume received an ATS score of ${atsScore}/100.

Key stats:
- Matched keywords: ${matchedKeywords.slice(0, 5).join(', ')}
- Top weakness: ${weaknesses[0] || 'None'}
- Priority suggestion: ${suggestions[0]?.text || 'None'}

Write a direct, actionable summary. Be specific and encouraging. Do not use bullet points.`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 200,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!response.ok) return null;
    const data = await response.json();
    return data.content?.[0]?.text || null;
  } catch {
    return null; // Graceful fallback - AI summary is optional
  }
};

// ─── Controllers ──────────────────────────────────────────────────────────────

/**
 * POST /api/analyses
 * Run ATS analysis on resume vs job description
 */
const createAnalysis = asyncHandler(async (req, res) => {
  const { error, value } = analysisSchema.validate(req.body);
  if (error) throw new AppError(error.details[0].message, 400);

  const { resumeText, resumeFileName, jobDescription, jobTitle } = value;

  // Run the deterministic ATS scoring engine
  const scores = calculateATSScore(resumeText, jobDescription);

  // Optionally get AI-generated summary
  const aiSummary = await getAISummary(
    scores.atsScore,
    scores.matchedKeywords,
    scores.weaknesses,
    scores.suggestions
  );

  // Save analysis to database
  const analysis = await Analysis.create({
    user: req.user._id,
    resumeFileName,
    resumeText: resumeText.substring(0, 10000), // Store first 10k chars
    jobDescription: jobDescription.substring(0, 5000),
    jobTitle: jobTitle || 'Not specified',
    ...scores,
    aiSummary,
  });

  // Increment user analysis count
  await User.findByIdAndUpdate(req.user._id, { $inc: { analysisCount: 1 } });

  res.status(201).json({
    message: 'Analysis complete!',
    analysis: {
      id: analysis._id,
      atsScore: analysis.atsScore,
      scoreGrade: analysis.scoreGrade,
      scoreBreakdown: analysis.scoreBreakdown,
      matchedKeywords: analysis.matchedKeywords,
      missingKeywords: analysis.missingKeywords,
      detectedSkills: analysis.detectedSkills,
      jobRequiredSkills: analysis.jobRequiredSkills,
      weaknesses: analysis.weaknesses,
      suggestions: analysis.suggestions,
      sectionsFound: analysis.sectionsFound,
      sectionsMissing: analysis.sectionsMissing,
      actionVerbsFound: analysis.actionVerbsFound,
      wordCount: analysis.wordCount,
      aiSummary: analysis.aiSummary,
      resumeFileName: analysis.resumeFileName,
      jobTitle: analysis.jobTitle,
      createdAt: analysis.createdAt,
    },
  });
});

/**
 * GET /api/analyses
 * Get paginated analysis history for current user
 */
const getAnalysisHistory = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(20, parseInt(req.query.limit) || 10);
  const skip = (page - 1) * limit;

  const [analyses, total] = await Promise.all([
    Analysis.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-resumeText -jobDescription') // Exclude large text fields from list
      .lean(),
    Analysis.countDocuments({ user: req.user._id }),
  ]);

  res.status(200).json({
    analyses,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasMore: skip + analyses.length < total,
    },
  });
});

/**
 * GET /api/analyses/:id
 * Get single analysis by ID
 */
const getAnalysisById = asyncHandler(async (req, res) => {
  const analysis = await Analysis.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).lean();

  if (!analysis) throw new AppError('Analysis not found.', 404);

  res.status(200).json({ analysis });
});

/**
 * DELETE /api/analyses/:id
 * Delete an analysis
 */
const deleteAnalysis = asyncHandler(async (req, res) => {
  const analysis = await Analysis.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!analysis) throw new AppError('Analysis not found.', 404);

  res.status(200).json({ message: 'Analysis deleted successfully.' });
});

/**
 * GET /api/analyses/stats/overview
 * Get user's overall statistics
 */
const getStats = asyncHandler(async (req, res) => {
  const analyses = await Analysis.find({ user: req.user._id })
    .select('atsScore scoreGrade createdAt')
    .lean();

  if (analyses.length === 0) {
    return res.status(200).json({
      totalAnalyses: 0,
      averageScore: 0,
      highestScore: 0,
      latestScore: 0,
      improvement: 0,
    });
  }

  const scores = analyses.map(a => a.atsScore);
  const avgScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const highestScore = Math.max(...scores);
  const latestScore = analyses[0].atsScore;

  // Calculate improvement (latest vs earliest)
  const improvement = analyses.length > 1
    ? latestScore - analyses[analyses.length - 1].atsScore
    : 0;

  res.status(200).json({
    totalAnalyses: analyses.length,
    averageScore: avgScore,
    highestScore,
    latestScore,
    improvement,
    recentScores: analyses.slice(0, 7).reverse().map(a => ({
      score: a.atsScore,
      date: a.createdAt,
    })),
  });
});

module.exports = {
  createAnalysis,
  getAnalysisHistory,
  getAnalysisById,
  deleteAnalysis,
  getStats,
};
