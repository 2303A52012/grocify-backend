import express from "express";
import Product from "../models/products_models.js";
import Category from "../models/category_model.js";
import Bill from "../models/bill_model.js";
import InventoryLog from "../models/inventory_log_model.js";
import generateBillNumber from "../utils/generateBillNumber.js";
import { authMiddleware } from "../middleware/auth.js";
import mongoose from "mongoose";

const router = express.Router();

const buildDayRange = () => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);

    const end = new Date();
    end.setHours(23, 59, 59, 999);

    return { start, end };
};

router.get("/health", (_req, res) => {
    res.json({ success: true });
});

router.get("/categories", async (_req, res) => {
    try {
        const categories = await Category.find({ isActive: true }).sort({ categoryName: 1 });
        res.json({ success: true, data: categories });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.get("/products", async (_req, res) => {
    try {
        const activeProducts = await Product.find({ isActive: { $ne: false } });
        const allProducts = await Product.find();

        // populate separately for response
        const products = await Product.find({ isActive: { $ne: false } })
            .populate("category", "categoryName")
            .sort({ createdAt: -1 });
        res.json({ success: true, meta: { activeCount: activeProducts.length, totalCount: allProducts.length }, data: products });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Return all products without isActive filter (debug)
router.get('/products/all', async (_req, res) => {
    try {
        const products = await Product.find().populate('category', 'categoryName').sort({ createdAt: -1 });
        const types = products.map(p => ({ _id: p._id, isActiveType: typeof p.isActive, isActiveValue: p.isActive }));
        res.json({ success: true, meta: { types }, data: products });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.get("/bills", async (_req, res) => {
    try {
        const bills = await Bill.find()
            .sort({ createdAt: -1 })
            .limit(50);

        res.json({ success: true, data: bills });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.get("/dashboard", async (_req, res) => {
    try {
        const { start, end } = buildDayRange();

        const [totalProducts, lowStockProducts, billsToday, salesToday, recentBills, recentActivities, topProducts] = await Promise.all([
            Product.countDocuments({ isActive: true }),
            Product.find({ isActive: true, $expr: { $lte: ["$stock", { $ifNull: ["$lowStockThreshold", 10] }] } })
                .populate("category", "categoryName")
                .sort({ stock: 1 })
                .limit(5),
            Bill.countDocuments({ createdAt: { $gte: start, $lte: end } }),
            Bill.aggregate([
                { $match: { createdAt: { $gte: start, $lte: end } } },
                { $group: { _id: null, total: { $sum: "$totalAmount" } } }
            ]),
            Bill.find().sort({ createdAt: -1 }).limit(5).select("billNumber totalAmount createdAt"),
            InventoryLog.find().sort({ createdAt: -1 }).limit(5).select("productName action quantity createdAt"),
            Bill.aggregate([
                { $unwind: "$items" },
                {
                    $group: {
                        _id: "$items.productName",
                        totalQuantity: { $sum: "$items.quantity" },
                        totalSales: { $sum: "$items.subtotal" }
                    }
                },
                { $sort: { totalQuantity: -1 } },
                { $limit: 5 },
                {
                    $project: {
                        _id: 0,
                        productName: "$_id",
                        totalQuantity: 1,
                        totalSales: 1
                    }
                }
            ])
        ]);

        res.json({
            success: true,
            data: {
                totalProducts,
                lowStockProducts,
                billsToday,
                todaySales: salesToday[0]?.total ?? 0,
                recentBills,
                recentActivities,
                topProducts
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

export default router;

// --- CRUD endpoints ---

// Create product
router.post('/products', authMiddleware, async (req, res) => {
    try {
        const payload = req.body;

        // accept category as id or name
        if (payload.category && typeof payload.category === 'string') {
            // if looks like an ObjectId, keep; otherwise try find by name
            const maybeCategory = await Category.findOne({ categoryName: payload.category });
            if (maybeCategory) payload.category = maybeCategory._id;
        }

        const product = await Product.create(payload);
        res.json({ success: true, data: product });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Update product
router.put('/products/:id', authMiddleware, async (req, res) => {
    try {
        const updated = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if(!updated) return res.status(404).json({ success:false, message:'Not found' });
        res.json({ success: true, data: updated });
    } catch(err){
        res.status(500).json({ success:false, message: err.message });
    }
});

// Soft-delete product
router.delete('/products/:id', authMiddleware, async (req, res) => {
    try {
        const updated = await Product.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
        if(!updated) return res.status(404).json({ success:false, message:'Not found' });
        res.json({ success: true, data: updated });
    } catch(err){
        res.status(500).json({ success:false, message: err.message });
    }
});

// Categories CRUD
router.post('/categories', authMiddleware, async (req, res) => {
    try {
        const cat = await Category.create(req.body);
        res.json({ success: true, data: cat });
    } catch(err){
        res.status(500).json({ success:false, message: err.message });
    }
});

router.put('/categories/:id', authMiddleware, async (req, res) => {
    try {
        const updated = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if(!updated) return res.status(404).json({ success:false, message:'Not found' });
        res.json({ success:true, data: updated });
    } catch(err){
        res.status(500).json({ success:false, message: err.message });
    }
});

router.delete('/categories/:id', authMiddleware, async (req, res) => {
    try {
        const updated = await Category.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
        if(!updated) return res.status(404).json({ success:false, message:'Not found' });
        res.json({ success:true, data: updated });
    } catch(err){
        res.status(500).json({ success:false, message: err.message });
    }
});

// Create bill: transactional - save bill, decrement stock, create inventory logs
router.post('/bills', authMiddleware, async (req, res) => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { items, paymentMethod, createdBy } = req.body;
        if (!items || !items.length) {
            await session.abortTransaction();
            session.endSession();
            return res.status(400).json({ success: false, message: 'Empty bill items' });
        }

        // compute totals
        let totalAmount = 0;
        let totalItems = 0;

        for (const it of items) {
            totalAmount += (it.subtotal ?? (it.unitPrice * it.quantity));
            totalItems += it.quantity;
        }

        const billNumber = await generateBillNumber();

        const billDoc = await Bill.create([{
            billNumber,
            items,
            totalItems,
            totalAmount,
            paymentMethod: paymentMethod || 'Cash',
            createdBy: createdBy || null
        }], { session });

        // update product stock and create inventory logs
        for (const it of items) {
            const product = await Product.findOne({ productId: it.productId }).session(session);
            if (!product) {
                await session.abortTransaction();
                session.endSession();
                return res.status(400).json({ success:false, message:`Product ${it.productId} not found` });
            }

            const prev = product.stock ?? 0;
            const newStock = prev - it.quantity;
            product.stock = newStock;
            await product.save({ session });

            await InventoryLog.create([{
                productId: it.productId,
                productName: it.productName,
                product: product._id,
                action: 'OUT',
                quantity: it.quantity,
                previousStock: prev,
                newStock,
                source: 'BILLING',
                remarks: ''
            }], { session });
        }

        await session.commitTransaction();
        session.endSession();

        res.json({ success: true, data: billDoc[0] });
    } catch (err) {
        await session.abortTransaction();
        session.endSession();
        console.error(err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// (debug endpoints removed)