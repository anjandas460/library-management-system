const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    author: {
      type: String,
      required: [true, 'Author is required'],
      trim: true,
    },
    isbn: {
      type: String,
      required: [true, 'ISBN is required'],
      unique: true,
      trim: true,
    },
    genre: {
      type: String,
      required: [true, 'Genre is required'],
      enum: [
        'Fiction',
        'Non-Fiction',
        'Science',
        'History',
        'Biography',
        'Technology',
        'Literature',
        'Children',
        'Other',
      ],
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    publisher: {
      type: String,
      trim: true,
    },
    publishedYear: {
      type: Number,
      min: [1000, 'Year must be valid'],
      max: [new Date().getFullYear(), 'Year cannot be in the future'],
    },
    totalCopies: {
      type: Number,
      required: [true, 'Total copies required'],
      min: [1, 'Must have at least 1 copy'],
      default: 1,
    },
    availableCopies: {
      type: Number,
      min: [0, 'Available copies cannot be negative'],
    },
    location: {
      shelf: String,
      row: String,
    },
    coverImage: {
      type: String,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Set availableCopies = totalCopies on creation
bookSchema.pre('save', function (next) {
  if (this.isNew) {
    this.availableCopies = this.totalCopies;
  }
  next();
});

// Virtual: availability status
bookSchema.virtual('status').get(function () {
  if (this.availableCopies === 0) return 'Unavailable';
  if (this.availableCopies < this.totalCopies * 0.3) return 'Low Stock';
  return 'Available';
});

bookSchema.set('toJSON', { virtuals: true });
bookSchema.index({ title: 'text', author: 'text', isbn: 'text' });

module.exports = mongoose.model('Book', bookSchema);
