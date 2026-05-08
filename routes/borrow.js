const express = require('express');
const router = express.Router();
const {
  borrowBook,
  returnBook,
  getBorrowRecords,
  getStats,
} = require('../controllers/borrowController');
const { protect, authorize } = require('../middleware/auth');

router.get('/stats', protect, authorize('librarian', 'admin'), getStats);
router.get('/', protect, getBorrowRecords);
router.post('/', protect, borrowBook);
router.put('/:id/return', protect, authorize('librarian', 'admin'), returnBook);

module.exports = router;
