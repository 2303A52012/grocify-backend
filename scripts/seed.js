import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Category from '../models/category_model.js';
import Product from '../models/products_models.js';
import User from '../models/user_model.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/Grocify';

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB for seeding');

  try {
    const existingCats = await Category.countDocuments();
    if (existingCats === 0) {
      const cats = [
        { categoryName: 'Groceries' },
        { categoryName: 'Dairy' },
        { categoryName: 'Snacks' },
        { categoryName: 'Beverages' }
      ];
      const created = await Category.insertMany(cats);
      console.log('Inserted categories:', created.map(c => c.categoryName));
    } else {
      console.log('Categories already exist, skipping categories insertion');
    }

    const categories = await Category.find();
    const catMap = {};
    categories.forEach(c => { catMap[c.categoryName] = c._id; });

    const existingProducts = await Product.countDocuments();
    if (existingProducts === 0) {
      const products = [
        { productId: 'PRD101', productName: 'Rice', category: catMap['Groceries'], price: 60, stock: 100, unit: 'Kg' },
        { productId: 'PRD102', productName: 'Sugar', category: catMap['Groceries'], price: 45, stock: 50, unit: 'Kg' },
        { productId: 'PRD103', productName: 'Milk', category: catMap['Dairy'], price: 30, stock: 20, unit: 'Litre' },
        { productId: 'PRD104', productName: 'Chips', category: catMap['Snacks'], price: 20, stock: 50, unit: 'Pack' },
        { productId: 'PRD105', productName: 'Coca Cola', category: catMap['Beverages'], price: 40, stock: 30, unit: 'Bottle' }
      ];

      const created = await Product.insertMany(products);
      console.log('Inserted products:', created.map(p => p.productName));
    } else {
      console.log('Products already exist, skipping products insertion');
    }

    const userCount = await User.countDocuments();
    if (userCount === 0) {
      const pwd = 'password';
      const createdUser = await User.create({ name: 'Admin', email: 'admin@example.com', password: pwd });
      console.log('Created demo user: admin@example.com / password');
    } else {
      console.log('Users already exist, skipping user creation');
    }

    console.log('Seeding complete');
  } catch (err) {
    console.error('Seeding error:', err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

run();
