const express = require('express');
const router = express.Router();
const {
  createAnalysis,
  getAnalysisHistory,
  getAnalysisById,
  deleteAnalysis,
  getStats,
} = require('../controllers/analysis.controller');
const { protect } = require('../middleware/auth.middleware');

// All routes protected
router.use(protect);

router.post('/', createAnalysis);
router.get('/', getAnalysisHistory);
router.get('/stats/overview', getStats);
router.get('/:id', getAnalysisById);
router.delete('/:id', deleteAnalysis);

module.exports = router;
