const mongoose = require('mongoose');

const borrowRecordSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    borrowDate: {
      type: Date,
      default: Date.now,
    },
    dueDate: {
      type: Date,
      required: true,
    },
    returnDate: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['borrowed', 'returned', 'overdue'],
      default: 'borrowed',
    },
    fine: {
      amount: { type: Number, default: 0 },
      paid: { type: Boolean, default: false },
    },
    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
  },
  { timestamps: true }
);

// Fine rate: 5 BDT per day overdue
borrowRecordSchema.methods.calculateFine = function () {
  const FINE_PER_DAY = 5;
  if (this.status === 'returned' && this.returnDate > this.dueDate) {
    const daysLate = Math.ceil(
      (this.returnDate - this.dueDate) / (1000 * 60 * 60 * 24)
    );
    return daysLate * FINE_PER_DAY;
  }
  if (this.status === 'overdue') {
    const daysLate = Math.ceil(
      (Date.now() - this.dueDate) / (1000 * 60 * 60 * 24)
    );
    return daysLate * FINE_PER_DAY;
  }
  return 0;
};

// Auto-update status to overdue
borrowRecordSchema.pre('save', function (next) {
  if (this.status === 'borrowed' && this.dueDate < new Date()) {
    this.status = 'overdue';
  }
  next();
});

module.exports = mongoose.model('BorrowRecord', borrowRecordSchema);
