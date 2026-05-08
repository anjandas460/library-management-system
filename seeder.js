const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Book = require('./models/Book');
const BorrowRecord = require('./models/BorrowRecord');

dotenv.config();

const usersData = [
  { name: 'Admin User',      email: 'admin@library.com',   password: 'admin123',   role: 'admin' },
  { name: 'Librarian Fatima',email: 'fatima@library.com',  password: 'lib123',     role: 'librarian' },
  { name: 'Rahim Khan',      email: 'rahim@example.com',   password: 'member123',  role: 'member' },
  { name: 'Nusrat Jahan',    email: 'nusrat@example.com',  password: 'member123',  role: 'member' },
  { name: 'Kamal Hossain',   email: 'kamal@example.com',   password: 'member123',  role: 'member' },
];

const booksData = [
  { title: 'Clean Code',              author: 'Robert C. Martin',     isbn: '978-0132350884', genre: 'Technology',  totalCopies: 5, publishedYear: 2008, publisher: 'Prentice Hall',    description: 'A handbook of agile software craftsmanship.' },
  { title: 'The Pragmatic Programmer',author: 'Andrew Hunt',          isbn: '978-0135957059', genre: 'Technology',  totalCopies: 4, publishedYear: 2019, publisher: 'Addison-Wesley' },
  { title: 'Design Patterns',         author: 'Gang of Four',         isbn: '978-0201633610', genre: 'Technology',  totalCopies: 3, publishedYear: 1994, publisher: 'Addison-Wesley' },
  { title: 'Sapiens',                 author: 'Yuval Noah Harari',    isbn: '978-0062316097', genre: 'History',     totalCopies: 6, publishedYear: 2011, publisher: 'Harper' },
  { title: 'Atomic Habits',           author: 'James Clear',          isbn: '978-0735211292', genre: 'Non-Fiction', totalCopies: 8, publishedYear: 2018, publisher: 'Avery' },
  { title: '1984',                    author: 'George Orwell',        isbn: '978-0451524935', genre: 'Fiction',     totalCopies: 10,publishedYear: 1949, publisher: 'Signet Classic' },
  { title: 'The Alchemist',           author: 'Paulo Coelho',         isbn: '978-0062315007', genre: 'Literature',  totalCopies: 7, publishedYear: 1988, publisher: 'HarperOne' },
  { title: 'A Brief History of Time', author: 'Stephen Hawking',      isbn: '978-0553380163', genre: 'Science',     totalCopies: 4, publishedYear: 1988, publisher: 'Bantam' },
  { title: 'Steve Jobs',              author: 'Walter Isaacson',      isbn: '978-1451648539', genre: 'Biography',   totalCopies: 3, publishedYear: 2011, publisher: 'Simon & Schuster' },
  { title: 'The Great Gatsby',        author: 'F. Scott Fitzgerald',  isbn: '978-0743273565', genre: 'Fiction',     totalCopies: 5, publishedYear: 1925, publisher: 'Scribner' },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB Atlas');

    // Clear old data
    await User.deleteMany();
    await Book.deleteMany();
    await BorrowRecord.deleteMany();
    console.log('🗑️  Cleared existing data');

    // Save users one by one so the pre('save') password hashing hook runs
    const createdUsers = [];
    for (const u of usersData) {
      const user = new User(u);
      await user.save(); // triggers bcrypt hashing
      createdUsers.push(user);
      console.log(`   Created user: ${user.email}`);
    }
    console.log(`✅ Seeded ${createdUsers.length} users (passwords hashed)`);

    // Books can use insertMany (no hooks needed)
    const createdBooks = await Book.insertMany(booksData);
    console.log(`✅ Seeded ${createdBooks.length} books`);

    // Sample borrow records
    const member = createdUsers.find(u => u.role === 'member');
    const book1  = createdBooks[0];
    const book2  = createdBooks[3];

    await BorrowRecord.create([
      { user: member._id, book: book1._id, dueDate: new Date(Date.now() + 7  * 24*60*60*1000) },
      { user: member._id, book: book2._id, dueDate: new Date(Date.now() - 3  * 24*60*60*1000) }, // overdue
    ]);
    await Book.findByIdAndUpdate(book1._id, { $inc: { availableCopies: -1 } });
    await Book.findByIdAndUpdate(book2._id, { $inc: { availableCopies: -1 } });
    console.log('✅ Sample borrow records created (1 active, 1 overdue)');

    console.log('\n🎉 Seeding complete! Login credentials:');
    console.log('   Admin:     admin@library.com   / admin123');
    console.log('   Librarian: fatima@library.com  / lib123');
    console.log('   Member:    rahim@example.com   / member123');

    process.exit(0);
  } catch (err) {
    console.error('❌ Seeder error:', err.message);
    process.exit(1);
  }
};

seed();
