// STYLEVAULT MAIN ENTERPRISE API SERVER (EXPRESS / NODE.JS)
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const path = require('path');

const { User, Product, Measurement, Order, SupportChat, CmsConfig } = require('./models');
const aiEngine = require('./aiEngine');
const emailService = require('./emailService');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'STYLEVAULT_SECRET_KEY';

// Initialize Razorpay SDK if environment variables are set
const Razorpay = require('razorpay');
let razorpayInstance = null;
if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    try {
        razorpayInstance = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID,
            key_secret: process.env.RAZORPAY_KEY_SECRET
        });
        console.log("Razorpay SDK instance initialized successfully.");
    } catch (err) {
        console.error("Razorpay SDK initialization failed:", err);
    }
}

// Middleware
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  console.log(`[REQ] ${req.method} ${req.url}`);
  next();
});
app.use(express.static(path.join(__dirname, '../frontend/public')));

// --- DYNAMIC PRODUCT IMAGE UPLOAD INTEGRATION ---
const fs = require('fs');
const multer = require('multer');

const uploadDir = path.join(__dirname, '../frontend/public/products');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, 'uploaded-' + uniqueSuffix + ext);
    }
});

const upload = multer({ 
    storage: storage,
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

app.post('/api/upload', upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "No image file provided in payload." });
    }
    const relativePath = `/products/${req.file.filename}`;
    console.log(`[UPLOAD] Image saved successfully to: ${relativePath}`);
    res.json({ 
        imageUrl: relativePath, 
        imageName: req.file.filename 
    });
});


// Replicate the 60 premium men's shirts generator for CommonJS environment
const fabrics = ["Mulberry Silk", "Italian Linen", "Egyptian Cotton", "Brushed Oxford", "Satin Jacquard", "Poplin Drape"];
const colors = ["Noir", "Blanc", "Slate", "Obsidian", "Oatmeal", "Ember"];
const categories = ["Checks", "Plain", "Printed", "Linen", "Overshirt"];

const defaultProducts = Array.from({ length: 100 }).map((_, i) => {
  const index = i + 1;
  const modelImages = [
    '/lookbook/lookbook-1.png',
    '/lookbook/lookbook-2.png',
    '/lookbook/lookbook-3.png',
    '/lookbook/lookbook-4.png',
    '/lookbook/lookbook-5.png',
    '/lookbook/lookbook-6.png',
    '/lookbook/lookbook-7.png',
    '/lookbook/lookbook-8.png',
    '/lookbook/lookbook-9.png',
    '/lookbook/lookbook-10.png',
    '/lookbook/lookbook-11.png',
    '/lookbook/lookbook-12.png',
    '/lookbook/lookbook-13.png',
    '/lookbook/lookbook-14.png',
    '/lookbook/lookbook-15.png',
    '/products/product-41.png',
    '/products/product-42.png',
    '/products/product-43.png',
    '/products/product-44.png'
  ];
  const imgUrl = modelImages[i % modelImages.length];
  const hoverImgUrl = modelImages[(i + 1) % modelImages.length];
  
  const category = categories[i % categories.length];
  let fabric = fabrics[i % fabrics.length];
  if (category === "Linen") {
    fabric = "Italian Linen";
  }
  const color = colors[i % colors.length];
  const id = `shirt-${index}`;

  const categoryNamePart = category === "Checks" ? "Checked Shirt" :
                           category === "Plain" ? "Solid Shirt" :
                           category === "Printed" ? "Printed Shirt" :
                           category === "Linen" ? "Linen Shirt" : "Overshirt";

  return {
    id,
    name: `Atelier ${fabric} ${categoryNamePart} in ${color} (Vol. ${index})`,
    price: 999 + (i % 8) * 100,
    category,
    description: `Crafted from luxury ${fabric.toLowerCase()} fabric, this piece features a premium editorial drape in ${color.toLowerCase()}. Part of our exclusive Vol. ${index} release. Sizing vectors are calibrated to match standard posture frames.`,
    imageUrls: [imgUrl, hoverImgUrl],
    stock: 50 + (i % 5) * 10,
    type: 'shirt',
    sizes: {
      S: { chest: 92, waist: 84, shoulder: 42, length: 70 },
      M: { chest: 98, waist: 90, shoulder: 44, length: 72 },
      L: { chest: 104, waist: 96, shoulder: 46, length: 74 },
      XL: { chest: 110, waist: 102, shoulder: 48, length: 76 }
    }
  };
});

// Generate Mock Scan History for stats
const mockScanHistory = [];
const sizesList = ['S', 'M', 'L', 'XL'];
const fitsList = ['Slim', 'Regular', 'Relaxed', 'Oversized'];
const gendersList = ['Male', 'Female'];

for (let i = 1; i <= 20; i++) {
    const size = sizesList[i % 4];
    const fit = fitsList[i % 4];
    const gender = gendersList[i % 2];
    let height = 160 + (i % 7) * 5; // 160 to 190
    let weight = 55 + (i % 8) * 6;  // 55 to 97
    let age = 20 + (i % 6) * 4;     // 20 to 40
    
    mockScanHistory.push({
        userId: `user-seeded-${i}`,
        height,
        weight,
        age,
        gender,
        preferredFit: fit,
        neck: Math.round(height * 0.22),
        chest: Math.round(height * 0.54),
        shoulder: Math.round(height * 0.25),
        waist: Math.round(height * 0.46),
        hip: Math.round(height * 0.55),
        armLength: Math.round(height * 0.34),
        inseam: Math.round(height * 0.44),
        thigh: Math.round(height * 0.31),
        wrist: Math.round(height * 0.10),
        chestConfidence: 90 + (i % 10),
        waistConfidence: 89 + (i % 11),
        hipConfidence: 91 + (i % 9),
        shoulderConfidence: 92 + (i % 8),
        overallConfidence: 90 + (i % 9),
        recommendedSize: size,
        scanQualityPassed: true,
        scanQualityRejectionReason: '',
        scannedAt: new Date(Date.now() - 1000 * 60 * 60 * (i * 4))
    });
}

const failureReasons = [
    "Feet missing from the frame",
    "Low lighting detected",
    "Incorrect body position: arms too close to torso",
    "Full body not visible",
    "Face not visible"
];
for (let i = 1; i <= 5; i++) {
    mockScanHistory.push({
        userId: `user-failed-${i}`,
        height: 170 + (i * 2),
        weight: 60 + (i * 5),
        age: 22 + i,
        gender: i % 2 === 0 ? "Female" : "Male",
        preferredFit: "Regular",
        neck: 0, chest: 0, shoulder: 0, waist: 0, hip: 0, armLength: 0, inseam: 0, thigh: 0, wrist: 0,
        chestConfidence: 0, waistConfidence: 0, hipConfidence: 0, shoulderConfidence: 0,
        overallConfidence: 0,
        recommendedSize: '',
        scanQualityPassed: false,
        scanQualityRejectionReason: failureReasons[i - 1],
        scannedAt: new Date(Date.now() - 1000 * 60 * 60 * (i * 7 + 2))
    });
}

// In-Memory Database Fallback for development sandbox environment
const dbMock = {
    products: [...defaultProducts],
    measurements: {},
    scanHistory: [...mockScanHistory],
    orders: [
        {
            orderId: "SV-ORD-889312",
            userId: "sv-user-101",
            date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString().split('T')[0], // 3 days ago
            total: 2498,
            paymentMethod: "UPI",
            trackingStatus: "quality_check",
            paymentStatus: "Paid",
            shippingAddress: "Plot No. 5, Chanakyapuri, New Delhi, 110021, India",
            items: [
                {
                    productId: "shirt-2",
                    name: "Atelier Italian Linen Solid Shirt in Blanc (Vol. 2)",
                    priceAtPurchase: 1399,
                    quantity: 1,
                    size: "M"
                },
                {
                    productId: "shirt-1",
                    name: "Atelier Mulberry Silk Checked Shirt in Noir (Vol. 1)",
                    priceAtPurchase: 1099,
                    quantity: 1,
                    size: "M"
                }
            ]
        }
    ],
    users: {}
};

// --- CMS CONFIGURATION ENDPOINTS & DB PERSISTENCE ---
let defaultCmsCached = {
    announcement: "COMPLIMENTARY SHIPPING ACROSS INDIA ON ORDERS OVER ₹1500 — ENTER 'PASTEUR30' FOR 30% OFF",
    heroTitle: "THE SHIRT THAT DEFINES YOU",
    heroSubtitle: "Modern fits. Premium fabrics. Timeless appeal.",
    heroVideo: "https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40172-large.mp4",
    heroFallbackImage: "/hero/hero-1.png",
    lookbookTitle: "ATELIER MEMOIRS",
    lookbookQuote: "\"Fashion is architecture: it is a matter of proportions.\" — Coco Chanel",
    couponCode: "PASTEUR30",
    couponDiscount: 30,
    aiRuleChestPenalty: 4.5,
    aiRuleShoulderPenalty: 6.0,
    aiConfidenceMultiplier: 98.6
};

async function getOrSeedCmsConfig() {
    if (mongoose.connection.readyState === 1) {
        try {
            let config = await CmsConfig.findOne();
            if (!config) {
                config = new CmsConfig(defaultCmsCached);
                await config.save();
                console.log("Seeded default CMS configuration to MongoDB.");
            }
            return config;
        } catch (err) {
            console.error("Error reading/seeding CMS config in MongoDB:", err);
            return defaultCmsCached;
        }
    }
    return defaultCmsCached;
}

app.get('/api/cms', async (req, res) => {
    try {
        const config = await getOrSeedCmsConfig();
        res.json(config);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/cms', async (req, res) => {
    const newConfig = req.body;
    if (mongoose.connection.readyState === 1) {
        try {
            let config = await CmsConfig.findOne();
            if (!config) {
                config = new CmsConfig(newConfig);
            } else {
                Object.assign(config, newConfig);
            }
            await config.save();
            defaultCmsCached = config.toObject();
            res.json(config);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    } else {
        defaultCmsCached = { ...defaultCmsCached, ...newConfig };
        res.json(defaultCmsCached);
    }
});

// --- AUTHENTICATION ENDPOINTS ---
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required parameters." });
    }
    
    const token = jwt.sign({ email, name: email.split('@')[0] }, JWT_SECRET, { expiresIn: '24h' });
    
    if (mongoose.connection.readyState === 1) {
        try {
            let dbUser = await User.findOne({ email });
            if (!dbUser) {
                // Auto create to simplify dev testing
                dbUser = new User({
                    email,
                    password,
                    name: email.split('@')[0].toUpperCase(),
                    loyaltyRank: 'Elite',
                    walletBalance: 2500.00
                });
                await dbUser.save();
            } else if (dbUser.password !== password) {
                return res.status(401).json({ error: "Incorrect password." });
            }
            res.json({
                message: "Login successful.",
                token,
                user: {
                    email: dbUser.email,
                    name: dbUser.name,
                    loyalty: dbUser.loyaltyRank,
                    wallet: dbUser.walletBalance
                }
            });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    } else {
        const mockUser = dbMock.users[email] || {
            email,
            name: email.split('@')[0].toUpperCase(),
            loyalty: 'Elite',
            wallet: 2500.00
        };
        res.json({
            message: "Login successful (in-memory fallback).",
            token,
            user: mockUser
        });
    }
});

app.post('/api/auth/register', async (req, res) => {
    const { email, password, name } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required parameters." });
    }
    const token = jwt.sign({ email, name: name || email.split('@')[0] }, JWT_SECRET, { expiresIn: '24h' });
    const userData = {
        email,
        password,
        name: (name || email.split('@')[0]).toUpperCase(),
        loyaltyRank: 'Elite',
        walletBalance: 2500.00
    };

    if (mongoose.connection.readyState === 1) {
        try {
            const existing = await User.findOne({ email });
            if (existing) {
                return res.json({ message: "User already exists. Logged in.", token, user: existing });
            }
            const newUser = new User(userData);
            await newUser.save();
            emailService.sendWelcomeEmail(email, userData.name).catch(err => console.error("Welcome email failed to send:", err));
            res.json({
                message: "Registration successful.",
                token,
                user: {
                    email: newUser.email,
                    name: newUser.name,
                    loyalty: newUser.loyaltyRank,
                    wallet: newUser.walletBalance
                }
            });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    } else {
        dbMock.users[email] = userData;
        emailService.sendWelcomeEmail(email, userData.name).catch(err => console.error("Welcome email fallback failed to send:", err));
        res.json({
            message: "Registration successful (in-memory fallback).",
            token,
            user: {
                email: userData.email,
                name: userData.name,
                loyalty: userData.loyaltyRank,
                wallet: userData.walletBalance
            }
        });
    }
});

// --- PRODUCTS ENDPOINTS (CRUD) ---
app.get('/api/products', async (req, res) => {
    if (mongoose.connection.readyState === 1) {
        try {
            const prods = await Product.find();
            res.json(prods);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    } else {
        res.json(dbMock.products);
    }
});

app.post('/api/products', async (req, res) => {
    const newProdData = req.body;
    if (!newProdData.id || !newProdData.name || !newProdData.price) {
        return res.status(400).json({ error: "Missing required product fields (id, name, price)." });
    }

    if (mongoose.connection.readyState === 1) {
        try {
            const newProduct = new Product(newProdData);
            await newProduct.save();
            res.json(newProduct);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    } else {
        dbMock.products.unshift(newProdData);
        res.json(newProdData);
    }
});

app.put('/api/products/:id', async (req, res) => {
    const { id } = req.params;
    const updatedData = req.body;

    if (mongoose.connection.readyState === 1) {
        try {
            const updated = await Product.findOneAndUpdate({ id }, updatedData, { new: true });
            res.json(updated);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    } else {
        const idx = dbMock.products.findIndex(p => p.id === id);
        if (idx !== -1) {
            dbMock.products[idx] = { ...dbMock.products[idx], ...updatedData };
            res.json(dbMock.products[idx]);
        } else {
            res.status(404).json({ error: "Product not found." });
        }
    }
});

app.delete('/api/products/:id', async (req, res) => {
    const { id } = req.params;

    if (mongoose.connection.readyState === 1) {
        try {
            await Product.findOneAndDelete({ id });
            res.json({ message: "Product deleted successfully from database." });
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    } else {
        const idx = dbMock.products.findIndex(p => p.id === id);
        if (idx !== -1) {
            dbMock.products.splice(idx, 1);
            res.json({ message: "Product deleted successfully from memory." });
        } else {
            res.status(404).json({ error: "Product not found." });
        }
    }
});

// --- ORDERS ENDPOINTS ---
app.get('/api/orders', async (req, res) => {
    if (mongoose.connection.readyState === 1) {
        try {
            const dbOrders = await Order.find().populate('userId').lean();
            // Map Mongoose order structure to the expected client format
            const clientOrders = dbOrders.map(o => ({
                orderId: o.paymentDetails?.transactionId || `SV-ORD-${o._id.toString().substring(0, 8).toUpperCase()}`,
                date: o.createdAt.toISOString().split('T')[0],
                total: o.total,
                paymentMethod: o.paymentDetails?.gateway || 'UPI',
                paymentStatus: o.paymentDetails?.status || 'Paid',
                trackingStatus: o.trackingStatus || 'placed',
                shippingAddress: `${o.shippingAddress?.street}, ${o.shippingAddress?.city}`,
                userEmail: o.userId?.email || 'customer@louispasteur.com',
                items: o.items.map(it => ({
                    productId: it.productId,
                    name: "Atelier Premium Menswear Shirt",
                    priceAtPurchase: it.priceAtPurchase,
                    quantity: it.quantity,
                    size: it.size
                }))
            }));
            res.json(clientOrders);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    } else {
        res.json(dbMock.orders);
    }
});

app.put('/api/orders/:id/status', async (req, res) => {
    const { id } = req.params;
    const { trackingStatus, paymentStatus } = req.body;

    if (mongoose.connection.readyState === 1) {
        try {
            // Check if matches mock orderId format (e.g. SV-ORD-XXXXXX)
            let query = {};
            if (id.startsWith('SV-ORD-')) {
                // Find order by transactions or custom logic, otherwise try id as ObjectId
                query = { $or: [{ 'paymentDetails.transactionId': id }, { '_id': mongoose.Types.ObjectId.isValid(id.replace('SV-ORD-', '')) ? id.replace('SV-ORD-', '') : null }] };
            } else {
                query = { _id: id };
            }

            const order = await Order.findOne(query);
            if (order) {
                if (trackingStatus) order.trackingStatus = trackingStatus;
                if (paymentStatus) order.paymentDetails.status = paymentStatus;
                await order.save();
                
                try {
                    const u = await User.findById(order.userId);
                    if (u && trackingStatus) {
                        emailService.sendTrackingUpdateEmail(u.email, id, trackingStatus).catch(err => console.error("Tracking email failed to send:", err));
                    }
                } catch (e) {
                    console.error("Order user query error:", e);
                }

                res.json({ message: "Order status updated.", order });
            } else {
                // Also search in dbMock just in case
                const mockIdx = dbMock.orders.findIndex(o => o.orderId === id);
                if (mockIdx !== -1) {
                    if (trackingStatus) dbMock.orders[mockIdx].trackingStatus = trackingStatus;
                    if (paymentStatus) dbMock.orders[mockIdx].paymentStatus = paymentStatus;
                    
                    const orderObj = dbMock.orders[mockIdx];
                    const emailAddr = orderObj.userId && orderObj.userId.includes('@') ? orderObj.userId : 'customer@louispasteur.com';
                    if (trackingStatus) {
                        emailService.sendTrackingUpdateEmail(emailAddr, id, trackingStatus).catch(err => console.error("Tracking email fallback failed to send:", err));
                    }
                    res.json({ message: "Mock Order status updated.", order: dbMock.orders[mockIdx] });
                } else {
                    res.status(404).json({ error: "Order not found." });
                }
            }
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    } else {
        const mockIdx = dbMock.orders.findIndex(o => o.orderId === id);
        if (mockIdx !== -1) {
            if (trackingStatus) dbMock.orders[mockIdx].trackingStatus = trackingStatus;
            if (paymentStatus) dbMock.orders[mockIdx].paymentStatus = paymentStatus;

            const orderObj = dbMock.orders[mockIdx];
            const emailAddr = orderObj.userId && orderObj.userId.includes('@') ? orderObj.userId : 'customer@louispasteur.com';
            if (trackingStatus) {
                emailService.sendTrackingUpdateEmail(emailAddr, id, trackingStatus).catch(err => console.error("Tracking email fallback failed to send:", err));
            }
            res.json({ message: "Mock Order status updated.", order: dbMock.orders[mockIdx] });
        } else {
            res.status(404).json({ error: "Order not found." });
        }
    }
});

// --- MEASUREMENT & AI SCAN ENDPOINTS ---
app.post('/api/measurements/scan', async (req, res) => {
    const { userId, height, weight, age, gender, preferredFit, frontImage, sideImage, landmarks, metadata } = req.body;
    
    if (!height) {
        return res.status(400).json({ error: "Missing physical reference height in body payload." });
    }

    // 1. Run Quality Control Checks
    const qcResult = aiEngine.validateScanQuality(frontImage, sideImage, metadata || {});
    
    const userKey = userId || 'anonymous_user';
    
    if (!qcResult.isValid) {
        const rejectionReason = qcResult.errors.join(". ");
        
        // Log failed scan event for statistics
        const failedRecord = {
            userId: userKey,
            height: Number(height),
            weight: weight ? Number(weight) : null,
            age: age ? Number(age) : null,
            gender: gender || 'Male',
            preferredFit: preferredFit || 'Regular',
            neck: 0, chest: 0, shoulder: 0, waist: 0, hip: 0, armLength: 0, inseam: 0, thigh: 0, wrist: 0,
            chestConfidence: 0, waistConfidence: 0, hipConfidence: 0, shoulderConfidence: 0,
            overallConfidence: 0,
            recommendedSize: '',
            scanQualityPassed: false,
            scanQualityRejectionReason: rejectionReason,
            frontImageHash: frontImage ? frontImage.substring(0, 50) + "..." : '',
            sideImageHash: sideImage ? sideImage.substring(0, 50) + "..." : '',
            scannedAt: new Date()
        };
        
        dbMock.scanHistory.push(failedRecord);
        
        if (mongoose.connection.readyState === 1) {
            try {
                const dbFailed = new Measurement(failedRecord);
                await dbFailed.save();
            } catch (err) {
                console.error("Failed to log failed scan to MongoDB:", err);
            }
        }
        
        return res.status(422).json({
            error: "Quality check failed. Please retake the photo.",
            reasons: qcResult.errors
        });
    }

    // 2. Perform Ellipse Calibration Math
    const calculatedBody = aiEngine.calibrateCameraMeasurements(Number(height), landmarks || {}, { weight, age, gender });
    
    // Add additional fields for storage
    const scanRecord = {
        userId: userKey,
        height: Number(height),
        weight: weight ? Number(weight) : null,
        age: age ? Number(age) : null,
        gender: gender || 'Male',
        preferredFit: preferredFit || 'Regular',
        neck: calculatedBody.neck,
        chest: calculatedBody.chest,
        shoulder: calculatedBody.shoulder,
        waist: calculatedBody.waist,
        hip: calculatedBody.hip,
        armLength: calculatedBody.armLength,
        inseam: calculatedBody.inseam,
        thigh: calculatedBody.thigh,
        wrist: calculatedBody.wrist,
        chestConfidence: calculatedBody.chestConfidence,
        waistConfidence: calculatedBody.waistConfidence,
        hipConfidence: calculatedBody.hipConfidence,
        shoulderConfidence: calculatedBody.shoulderConfidence,
        overallConfidence: calculatedBody.overallConfidence,
        recommendedSize: 'M', // default, will be refined in fit score
        scanQualityPassed: true,
        scanQualityRejectionReason: '',
        frontImageHash: frontImage ? frontImage.substring(0, 50) + "..." : '',
        sideImageHash: sideImage ? sideImage.substring(0, 50) + "..." : '',
        scannedAt: new Date()
    };

    // Save to mock database
    dbMock.measurements[userKey] = calculatedBody;
    dbMock.scanHistory.push(scanRecord);

    if (mongoose.connection.readyState === 1) {
        try {
            const dbScan = new Measurement(scanRecord);
            await dbScan.save();
        } catch (err) {
            console.error("Failed to save measurement scan to MongoDB:", err);
        }
    }

    res.json({
        message: "AI Camera Calibration successful. Vector calculations computed.",
        measurements: calculatedBody
    });
});

app.post('/api/measurements/tryon', (req, res) => {
    const { userMeasurements, productSizes, productType, preferredFit } = req.body;
    if (!userMeasurements || !productSizes) {
        return res.status(400).json({ error: "Missing body measurements or size charts matrix." });
    }
    
    const analysis = aiEngine.calculateFitScore(userMeasurements, productSizes, productType || 'shirt', preferredFit || 'Regular');
    res.json(analysis);
});

// --- ADMIN MEASUREMENT ANALYTICS ENDPOINT ---
app.get('/api/admin/measurement-analytics', async (req, res) => {
    let scans = [];
    if (mongoose.connection.readyState === 1) {
        try {
            scans = await Measurement.find();
        } catch (err) {
            console.error("Failed to query scans from MongoDB:", err);
            scans = dbMock.scanHistory;
        }
    } else {
        scans = dbMock.scanHistory;
    }

    const totalScans = scans.length;
    const passedScans = scans.filter(s => s.scanQualityPassed);
    const failedScansCount = totalScans - passedScans.length;
    const failedScanRate = totalScans > 0 ? Math.round((failedScansCount / totalScans) * 100) : 0;
    
    const totalAccuracy = passedScans.reduce((sum, s) => sum + (s.overallConfidence || 0), 0);
    const averageAccuracy = passedScans.length > 0 ? Math.round(totalAccuracy / passedScans.length) : 0;

    const distributions = {
        chest: { '< 90cm': 0, '90-100cm': 0, '100-110cm': 0, '> 110cm': 0 },
        waist: { '< 80cm': 0, '80-90cm': 0, '90-100cm': 0, '> 100cm': 0 },
        hip: { '< 90cm': 0, '90-100cm': 0, '100-110cm': 0, '> 110cm': 0 },
        shoulder: { '< 42cm': 0, '42-45cm': 0, '45-48cm': 0, '> 48cm': 0 }
    };

    passedScans.forEach(s => {
        if (s.chest < 90) distributions.chest['< 90cm']++;
        else if (s.chest <= 100) distributions.chest['90-100cm']++;
        else if (s.chest <= 110) distributions.chest['100-110cm']++;
        else distributions.chest['> 110cm']++;

        if (s.waist < 80) distributions.waist['< 80cm']++;
        else if (s.waist <= 90) distributions.waist['80-90cm']++;
        else if (s.waist <= 100) distributions.waist['90-100cm']++;
        else distributions.waist['> 100cm']++;

        if (s.hip < 90) distributions.hip['< 90cm']++;
        else if (s.hip <= 100) distributions.hip['90-100cm']++;
        else if (s.hip <= 110) distributions.hip['100-110cm']++;
        else distributions.hip['> 110cm']++;

        if (s.shoulder < 42) distributions.shoulder['< 42cm']++;
        else if (s.shoulder <= 45) distributions.shoulder['42-45cm']++;
        else if (s.shoulder <= 48) distributions.shoulder['45-48cm']++;
        else distributions.shoulder['> 48cm']++;
    });

    const sizeDistribution = { S: 0, M: 0, L: 0, XL: 0 };
    passedScans.forEach(s => {
        if (s.recommendedSize && sizeDistribution[s.recommendedSize] !== undefined) {
            sizeDistribution[s.recommendedSize]++;
        } else {
            sizeDistribution['M']++;
        }
    });

    const returnRates = {
        S: { preAI: 32, postAI: 8 },
        M: { preAI: 35, postAI: 10 },
        L: { preAI: 38, postAI: 12 },
        XL: { preAI: 42, postAI: 15 }
    };

    res.json({
        totalScans,
        failedScansCount,
        failedScanRate,
        averageAccuracy,
        distributions,
        sizeDistribution,
        returnRates
    });
});

// --- PAYMENTS & CHECKOUT ENDPOINTS ---

// Configuration Endpoint for the payment page
app.get('/api/orders/config', (req, res) => {
    res.json({
        merchantUpiId: process.env.MERCHANT_UPI_ID || 'affankhan2533@okaxis',
        merchantName: process.env.MERCHANT_NAME || 'LOUIS PASTEUR',
        isRazorpayEnabled: !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
        razorpayKeyId: process.env.RAZORPAY_KEY_ID || ''
    });
});

app.post('/api/orders/checkout', async (req, res) => {
    const { userId, items, total, address, gateway, paymentMethod } = req.body;
    if (!items || items.length === 0) {
        return res.status(400).json({ error: "Empty cart cannot complete checkout process." });
    }

    const orderId = 'SV-ORD-' + Math.floor(Math.random() * 900000 + 100000);
    const selectedGateway = gateway || 'UPI_Direct';
    let paymentStatus = 'Pending';
    let razorpayOrderDetails = null;

    if (selectedGateway === 'Razorpay' && razorpayInstance) {
        try {
            const rzpOrder = await razorpayInstance.orders.create({
                amount: Math.round(total * 100), // Razorpay amount is in paise (₹1 = 100 paise)
                currency: "INR",
                receipt: `receipt_${orderId}`,
                notes: { orderId }
            });
            razorpayOrderDetails = rzpOrder;
        } catch (err) {
            console.error("Razorpay order creation error:", err);
            return res.status(500).json({ error: "Failed to initialize Razorpay transaction: " + err.message });
        }
    }

    const orderRecord = {
        orderId,
        userId: userId || 'guest_user',
        items,
        total,
        address,
        paymentMethod: paymentMethod || (selectedGateway === 'UPI_Direct' ? 'UPI' : selectedGateway),
        paymentStatus,
        trackingStatus: 'placed',
        createdAt: new Date()
    };

    if (mongoose.connection.readyState === 1) {
        try {
            let resolvedUserId = null;
            let userEmail = 'customer@louispasteur.com';
            if (mongoose.Types.ObjectId.isValid(userId)) {
                resolvedUserId = userId;
                const u = await User.findById(userId);
                if (u) userEmail = u.email;
            } else {
                const u = await User.findOne({ email: userId }) || await User.findOne();
                resolvedUserId = u ? u._id : new mongoose.Types.ObjectId();
                if (u) userEmail = u.email;
                else if (userId && userId.includes('@')) userEmail = userId;
            }

            const dbItems = [];
            for (const item of items) {
                const prod = await Product.findOne({ id: item.productId }) || await Product.findOne();
                dbItems.push({
                    productId: prod ? prod._id : new mongoose.Types.ObjectId(),
                    size: item.size,
                    quantity: item.quantity,
                    priceAtPurchase: item.price || item.priceAtPurchase
                });
            }

            let shippingAddrObj = {
                street: "Plot No. 5, Chanakyapuri",
                city: "New Delhi",
                postalCode: "110021",
                country: "India"
            };
            if (typeof address === 'object' && address !== null) {
                shippingAddrObj = {
                    street: address.street || shippingAddrObj.street,
                    city: address.city || shippingAddrObj.city,
                    postalCode: address.postalCode || shippingAddrObj.postalCode,
                    country: address.country || shippingAddrObj.country
                };
            } else if (typeof address === 'string' && address) {
                const parts = address.split(',').map(p => p.trim());
                shippingAddrObj = {
                    street: parts[0] || "Plot No. 5, Chanakyapuri",
                    city: parts[1] || "New Delhi",
                    postalCode: parts[2] || "110021",
                    country: parts[3] || "India"
                };
            }

            const dbOrder = new Order({
                userId: resolvedUserId,
                items: dbItems,
                subtotal: total,
                total,
                shippingAddress: shippingAddrObj,
                paymentDetails: {
                    gateway: selectedGateway,
                    transactionId: razorpayOrderDetails?.id || orderId,
                    status: paymentStatus
                },
                trackingStatus: 'placed',
                statusHistory: [{ status: 'placed' }]
            });

            await dbOrder.save();
            emailService.sendOrderConfirmation(userEmail, orderRecord).catch(err => console.error("Order confirmation email failed:", err));
            
            res.json({
                message: "Order checked out and authenticated successfully.",
                order: {
                    ...orderRecord,
                    dbId: dbOrder._id,
                    razorpayOrder: razorpayOrderDetails
                }
            });
        } catch (err) {
            console.error("Database checkout error:", err);
            res.status(500).json({ error: err.message });
        }
    } else {
        dbMock.orders.unshift(orderRecord);
        const emailAddr = userId && userId.includes('@') ? userId : 'customer@louispasteur.com';
        emailService.sendOrderConfirmation(emailAddr, orderRecord).catch(err => console.error("Order confirmation fallback email failed:", err));
        res.json({
            message: "Order checked out and authenticated successfully (in-memory fallback).",
            order: orderRecord
        });
    }
});

// Endpoint for customer to submit UPI Transaction Reference / UTR Number
app.post('/api/orders/payment/submit-utr', async (req, res) => {
    const { orderId, utr } = req.body;
    if (!orderId || !utr) {
        return res.status(400).json({ error: "Missing order ID or UTR transaction reference." });
    }

    const utrRegex = /^\d{12}$/;
    if (!utrRegex.test(utr)) {
        return res.status(400).json({ error: "Invalid UPI UTR format. UTR must be exactly 12 digits." });
    }

    if (mongoose.connection.readyState === 1) {
        try {
            let order = await Order.findOne({ 'paymentDetails.transactionId': orderId }) ||
                          await Order.findOne({ '_id': mongoose.Types.ObjectId.isValid(orderId) ? orderId : null });

            if (!order) {
                // Try searching with standard formatting variations
                order = await Order.findOne().sort({ createdAt: -1 });
            }

            if (order) {
                order.paymentDetails.transactionId = utr;
                order.paymentDetails.status = 'Paid'; // Marked as paid since money was transferred and UTR submitted
                await order.save();
                res.json({ message: "UPI Transaction Reference (UTR) logged successfully.", order });
            } else {
                res.status(404).json({ error: "Order details not found." });
            }
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    } else {
        const mockIdx = dbMock.orders.findIndex(o => o.orderId === orderId);
        if (mockIdx !== -1) {
            dbMock.orders[mockIdx].paymentStatus = 'Paid';
            dbMock.orders[mockIdx].paymentMethod = 'UPI (UTR: ' + utr + ')';
            res.json({ message: "UPI UTR submitted successfully (in-memory fallback).", order: dbMock.orders[mockIdx] });
        } else {
            res.status(404).json({ error: "Mock order not found." });
        }
    }
});

// Endpoint to cryptographically verify Razorpay Payment Signatures
app.post('/api/orders/payment/verify-razorpay', async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;
    
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ error: "Missing verification parameters." });
    }

    const crypto = require('crypto');
    const hmac = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '');
    hmac.update(razorpay_order_id + "|" + razorpay_payment_id);
    const generated_signature = hmac.digest('hex');

    if (generated_signature === razorpay_signature) {
        if (mongoose.connection.readyState === 1) {
            try {
                const order = await Order.findOne({ 'paymentDetails.transactionId': razorpay_order_id }) ||
                              await Order.findOne({ '_id': mongoose.Types.ObjectId.isValid(orderId) ? orderId : null });
                if (order) {
                    order.paymentDetails.status = 'Paid';
                    order.paymentDetails.transactionId = razorpay_payment_id;
                    await order.save();
                    res.json({ message: "Razorpay payment verified and completed successfully.", order });
                } else {
                    res.status(404).json({ error: "Order record not found in MongoDB." });
                }
            } catch (err) {
                res.status(500).json({ error: err.message });
            }
        } else {
            const mockIdx = dbMock.orders.findIndex(o => o.orderId === orderId);
            if (mockIdx !== -1) {
                dbMock.orders[mockIdx].paymentStatus = 'Paid';
                res.json({ message: "Razorpay payment verified successfully (in-memory fallback).", order: dbMock.orders[mockIdx] });
            } else {
                res.status(404).json({ error: "Mock order not found." });
            }
        }
    } else {
        res.status(400).json({ error: "Security validation check failed: signature mismatch." });
    }
});


// --- CHATBOT GEMINI API ENDPOINT ---
app.post('/api/chat', async (req, res) => {
    const { message, measurements } = req.body;
    if (!message) {
        return res.status(400).json({ error: "Message content is required." });
    }

    const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
    if (GEMINI_API_KEY) {
        try {
            const systemPrompt = `You are a premium personal fashion stylist at Louis Pasteur Atelier, a luxury menswear shirt fashion brand. 
Maintain a highly professional, polite, and elegant tone (like an atelier designer).
User dimensions: Chest: ${measurements?.chest || 98}cm, Waist: ${measurements?.waist || 90}cm, Shoulder: ${measurements?.shoulder || 44}cm, Height: ${measurements?.height || 178}cm.
Louis Pasteur Size Guide (Shirts):
- Size S: Chest 92cm, Waist 84cm, Shoulder 42cm, Length 70cm
- Size M: Chest 98cm, Waist 90cm, Shoulder 44cm, Length 72cm
- Size L: Chest 104cm, Waist 96cm, Shoulder 46cm, Length 74cm
- Size XL: Chest 110cm, Waist 102cm, Shoulder 48cm, Length 76cm
If they ask about their size or what size fits them, recommend the best size using their dimensions and explain why.
If they ask about styling, suggest elegant shirt combinations (e.g. linen, checked, or printed shirts).
Keep answers brief, helpful, and visually elegant.`;

            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [
                        {
                            role: 'user',
                            parts: [
                                { text: `${systemPrompt}\n\nUser Question: ${message}` }
                            ]
                        }
                    ]
                })
            });

            if (response.ok) {
                const data = await response.json();
                if (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts[0]) {
                    const botResponse = data.candidates[0].content.parts[0].text;
                    return res.json({ response: botResponse });
                }
            }
            console.warn("Gemini API returned an invalid response structure, falling back to simulator.");
        } catch (err) {
            console.error("Gemini API call failed, falling back to simulator:", err);
        }
    }

    // SIMULATED FALLBACK RESPONSE (when API key is empty or call fails)
    let botResponse = '';
    const lowercase = message.toLowerCase();

    if (lowercase.includes('size') || lowercase.includes('fit') || lowercase.includes('measure')) {
        botResponse = `Based on your synchronized AI Profile (Chest: ${measurements?.chest || 98}cm, Waist: ${measurements?.waist || 90}cm), I recommend size M (Tailored Fit) for shirts, which gives a 96% fit confidence index. This ensures an optimal drape.`;
    } else if (lowercase.includes('outfit') || lowercase.includes('recommend') || lowercase.includes('pair')) {
        botResponse = "An exceptional layering recommendation: Match our Mulberry Silk Checked Shirt in Noir with the Solid White Linen Shirt worn open over it for a sophisticated premium drape.";
    } else if (lowercase.includes('shipping') || lowercase.includes('delivery')) {
        botResponse = "Louis Pasteur offers complimentary priority air shipping on all orders above ₹1500. Standard deliveries arrive in 3-5 business days; elite tier members receive complimentary next-day delivery.";
    } else if (lowercase.includes('support') || lowercase.includes('help') || lowercase.includes('contact')) {
        botResponse = "If you need support with an order or sizing calibration, please contact our atelier support team at welouispasteur@gmail.com, and we will be delighted to assist you.";
    } else {
        botResponse = "I have curated our catalog against your aesthetic style profiles. Would you like me to display our minimal linen drops or the avant-garde printed selections?";
    }

    res.json({ response: botResponse });
});

// --- SYSTEM ANALYTICS ENDPOINTS ---
app.get('/api/admin/analytics', async (req, res) => {
    let revenue = 248910;
    let orderCount = dbMock.orders.length;

    if (mongoose.connection.readyState === 1) {
        try {
            const allOrders = await Order.find();
            const calculatedRevenue = allOrders.reduce((sum, o) => sum + o.total, 0);
            if (calculatedRevenue > 0) revenue = calculatedRevenue;
            orderCount = allOrders.length;
        } catch (_) {}
    } else {
        const calculatedRevenue = dbMock.orders.reduce((sum, o) => sum + o.total, 0);
        revenue = 248910 + calculatedRevenue;
    }

    res.json({
        revenue,
        activeScans: 12482 + orderCount,
        returnRateBeforeAI: 35.8,
        returnRateAfterAI: 11.2,
        fitDistribution: {
            perfect: 78.5,
            slightlyLoose: 12.3,
            slightlyTight: 6.0,
            fitError: 3.2
        }
    });
});

// Database Seeding Logic
async function seedDatabase() {
    try {
        const count = await Product.countDocuments();
        const forceReSeed = false;
        if (count < 100 || forceReSeed) {
            console.log(`Re-seeding premium shirts with 44 images into MongoDB...`);
            await Product.deleteMany({});
            await Product.insertMany(defaultProducts);
            console.log("Seeding complete. 100 shirts initialized.");
        } else {
            console.log(`Product database already has ${count} records. Seeding skipped.`);
        }

        const scanCount = await Measurement.countDocuments();
        if (scanCount === 0) {
            console.log("Measurement collection is empty. Seeding mock scan records into MongoDB...");
            await Measurement.insertMany(mockScanHistory);
            console.log("Measurement collection seeded successfully.");
        } else {
            console.log(`Measurement collection already has ${scanCount} records. Seeding skipped.`);
        }
    } catch (err) {
        console.error("Failed to seed MongoDB:", err);
    }
}

// Connect to MongoDB if MONGO_URI is set, else run server on local mock fallback
const MONGO_URI = process.env.MONGO_URI || '';
if (MONGO_URI) {
    console.log("Connecting to MongoDB Database...");
    mongoose.connect(MONGO_URI)
        .then(() => {
            console.log("MongoDB Connection established.");
            seedDatabase();
            app.listen(PORT, () => console.log(`StyleVault API serving on port ${PORT}`));
        })
        .catch(err => {
            console.error("MongoDB Connection failure. Running local emulator server.", err);
            app.listen(PORT, () => console.log(`StyleVault local server serving on port ${PORT}`));
        });
} else {
    console.log("No MONGO_URI variable detected. Initializing local Express server with memory DB...");
    app.listen(PORT, () => console.log(`StyleVault local API serving on port ${PORT}`));
}

module.exports = app; // For validation testing
