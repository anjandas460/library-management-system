const User = require('../models/User');
const BorrowRecord = require('../models/BorrowRecord');

// @desc    Get all users
// @route   GET /api/users
exports.getUsers = async (req, res) => {
  try {
    const { role, search, page = 1, limit = 10 } = req.query;
    const query = {};

    if (role) query.role = role;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { membershipId: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;
    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    res.json({ success: true, total, page: Number(page), users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single user with borrow history
// @route   GET /api/users/:id
exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const borrowHistory = await BorrowRecord.find({ user: user._id })
      .populate('book', 'title author isbn')
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({ success: true, user, borrowHistory });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update user (admin)
// @route   PUT /api/users/:id
exports.updateUser = async (req, res) => {
  try {
    const { name, email, role, phone, address, isActive } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, role, phone, address, isActive },
      { new: true, runValidators: true }
    );

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Deactivate / activate user
// @route   PATCH /api/users/:id/toggle
exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'}`,
      isActive: user.isActive,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get overdue books report
// @route   GET /api/users/reports/overdue
exports.getOverdueReport = async (req, res) => {
  try {
    const overdue = await BorrowRecord.find({ status: 'overdue' })
      .populate('user', 'name email membershipId phone')
      .populate('book', 'title author isbn')
      .sort({ dueDate: 1 });

    const report = overdue.map((r) => ({
      recordId: r._id,
      member: r.user,
      book: r.book,
      borrowDate: r.borrowDate,
      dueDate: r.dueDate,
      daysOverdue: Math.ceil((Date.now() - r.dueDate) / (1000 * 60 * 60 * 24)),
      estimatedFine: r.calculateFine(),
    }));

    res.json({ success: true, total: report.length, report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
