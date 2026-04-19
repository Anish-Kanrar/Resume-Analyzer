/**
 * Analysis Model
 * Stores resume analysis results with ATS scoring breakdown
 */

const mongoose = require('mongoose');

const scoreBreakdownSchema = new mongoose.Schema({
  keywordMatch: {
    score: { type: Number, min: 0, max: 40 },
    weight: { type: Number, default: 40 },
    details: String,
  },
  skillsRelevance: {
    score: { type: Number, min: 0, max: 30 },
    weight: { type: Number, default: 30 },
    details: String,
  },
  structureCompleteness: {
    score: { type: Number, min: 0, max: 20 },
    weight: { type: Number, default: 20 },
    details: String,
  },
  actionVerbs: {
    score: { type: Number, min: 0, max: 10 },
    weight: { type: Number, default: 10 },
    details: String,
  },
}, { _id: false });

const analysisSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  resumeFileName: {
    type: String,
    required: true,
  },
  resumeText: {
    type: String,
    required: true,
  },
  jobDescription: {
    type: String,
    required: true,
  },
  jobTitle: {
    type: String,
    default: 'Not specified',
  },

  // ─── ATS Score ─────────────────────────────────────────────────────────
  atsScore: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  scoreBreakdown: scoreBreakdownSchema,
  scoreGrade: {
    type: String,
    enum: ['Excellent', 'Good', 'Fair', 'Poor'],
  },

  // ─── Keywords & Skills ────────────────────────────────────────────────
  matchedKeywords: [{ type: String }],
  missingKeywords: [{ type: String }],
  detectedSkills: [{ type: String }],
  jobRequiredSkills: [{ type: String }],

  // ─── Feedback & Suggestions ────────────────────────────────────────────
  weaknesses: [{ type: String }],
  suggestions: [{
    category: String,
    priority: { type: String, enum: ['high', 'medium', 'low'] },
    text: String,
  }],

  // ─── Resume Structure Analysis ─────────────────────────────────────────
  sectionsFound: [{ type: String }],
  sectionsMissing: [{ type: String }],
  actionVerbsFound: [{ type: String }],
  wordCount: Number,

  // ─── AI-Generated Summary ──────────────────────────────────────────────
  aiSummary: {
    type: String,
    default: null,
  },

}, {
  timestamps: true,
});

// ─── Virtual: Score Grade ────────────────────────────────────────────────────
analysisSchema.pre('save', function (next) {
  if (this.atsScore >= 80) this.scoreGrade = 'Excellent';
  else if (this.atsScore >= 60) this.scoreGrade = 'Good';
  else if (this.atsScore >= 40) this.scoreGrade = 'Fair';
  else this.scoreGrade = 'Poor';
  next();
});

// ─── Index for efficient history queries ────────────────────────────────────
analysisSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Analysis', analysisSchema);
