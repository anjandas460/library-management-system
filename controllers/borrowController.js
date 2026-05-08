const BorrowRecord = require('../models/BorrowRecord');
const Book = require('../models/Book');
const User = require('../models/User');

// @desc    Borrow a book
// @route   POST /api/borrow
exports.borrowBook = async (req, res) => {
  try {
    const { bookId, userId, dueDate } = req.body;

    // Allow librarian to borrow on behalf of a user, or member borrows for themselves
    const borrowerId = userId || req.user.id;

    const book = await Book.findById(bookId);
    if (!book || !book.isActive) {
      return res.status(404).json({ success: false, message: 'Book not found' });
    }
    if (book.availableCopies <= 0) {
      return res.status(400).json({ success: false, message: 'No copies available' });
    }

    // Check if user already has this book borrowed
    const existing = await BorrowRecord.findOne({
      user: borrowerId,
      book: bookId,
      status: { $in: ['borrowed', 'overdue'] },
    });
    if (existing) {
      return res.status(400).json({ success: false, message: 'User already has this book borrowed' });
    }

    const due = dueDate ? new Date(dueDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); // default 14 days

    const record = await BorrowRecord.create({
      user: borrowerId,
      book: bookId,
      dueDate: due,
    });

    // Decrement available copies and track on user
    await Book.findByIdAndUpdate(bookId, { $inc: { availableCopies: -1 } });
    await User.findByIdAndUpdate(borrowerId, { $push: { borrowedBooks: record._id } });

    await record.populate([
      { path: 'user', select: 'name email membershipId' },
      { path: 'book', select: 'title author isbn' },
    ]);

    res.status(201).json({ success: true, record });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Return a book
// @route   PUT /api/borrow/:id/return
exports.returnBook = async (req, res) => {
  try {
    const record = await BorrowRecord.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, message: 'Borrow record not found' });
    }
    if (record.status === 'returned') {
      return res.status(400).json({ success: false, message: 'Book already returned' });
    }

    record.returnDate = new Date();
    record.status = 'returned';
    record.fine.amount = record.calculateFine();
    await record.save();

    await Book.findByIdAndUpdate(record.book, { $inc: { availableCopies: 1 } });
    await User.findByIdAndUpdate(record.user, { $pull: { borrowedBooks: record._id } });

    await record.populate([
      { path: 'user', select: 'name email membershipId' },
      { path: 'book', select: 'title author isbn' },
    ]);

    res.json({ success: true, record, fine: record.fine.amount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all borrow records
// @route   GET /api/borrow
exports.getBorrowRecords = async (req, res) => {
  try {
    const { status, userId, page = 1, limit = 10 } = req.query;
    const query = {};

    // Members can only see their own records
    if (req.user.role === 'member') {
      query.user = req.user.id;
    } else if (userId) {
      query.user = userId;
    }

    if (status) query.status = status;

    const skip = (page - 1) * limit;
    const total = await BorrowRecord.countDocuments(query);
    const records = await BorrowRecord.find(query)
      .populate('user', 'name email membershipId')
      .populate('book', 'title author isbn')
      .skip(skip)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    res.json({ success: true, total, page: Number(page), records });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get dashboard statistics
// @route   GET /api/borrow/stats
exports.getStats = async (req, res) => {
  try {
    const [totalBooks, availableBooks, totalUsers, borrowedNow, overdueNow] = await Promise.all([
      Book.countDocuments({ isActive: true }),
      Book.countDocuments({ isActive: true, availableCopies: { $gt: 0 } }),
      User.countDocuments({ isActive: true }),
      BorrowRecord.countDocuments({ status: 'borrowed' }),
      BorrowRecord.countDocuments({ status: 'overdue' }),
    ]);

    res.json({
      success: true,
      stats: { totalBooks, availableBooks, totalUsers, borrowedNow, overdueNow },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
