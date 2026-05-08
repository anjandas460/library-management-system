const express = require('express');
const router = express.Router();
const {
  getUsers,
  getUser,
  updateUser,
  toggleUserStatus,
  getOverdueReport,
} = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/reports/overdue', authorize('librarian', 'admin'), getOverdueReport);
router.get('/', authorize('librarian', 'admin'), getUsers);
router.get('/:id', authorize('librarian', 'admin'), getUser);
router.put('/:id', authorize('admin'), updateUser);
router.patch('/:id/toggle', authorize('admin'), toggleUserStatus);

module.exports = router;
