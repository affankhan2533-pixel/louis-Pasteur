// STYLEVAULT DATABASE MODEL SCHEMAS (MONGODB / MONGOOSE)

const mongoose = require('mongoose');

// 1. USER PROFILE SCHEMA
const UserSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true, index: true },
    password: { type: String, required: true },
    name: { type: String, required: true },
    styleProfile: {
        aesthetic: { type: String, enum: ['minimalist', 'streetwear', 'classic', 'avantgarde'], default: 'minimalist' },
        preferredSizes: {
            tops: { type: String, default: 'M' },
            bottoms: { type: String, default: 'M' }
        }
    },
    loyaltyRank: { type: String, enum: ['Silver', 'Gold', 'Elite'], default: 'Silver' },
    walletBalance: { type: Number, default: 350.00 },
    referralCode: { type: String, unique: true },
    referredBy: { type: String },
    deviceToken: { type: String }, // For Push Notifications
    createdAt: { type: Date, default: Date.now }
});

// 2. PRODUCT & SIZE SPECIFICATION SCHEMA
const ProductSchema = new mongoose.Schema({
    id: { type: String, unique: true, required: true, index: true },
    name: { type: String, required: true, index: true },
    category: { type: String, required: true, index: true },
    price: { type: Number, required: true },
    description: { type: String, required: true },
    imageUrls: [{ type: String }],
    videoUrl: { type: String },
    stock: { type: Number, default: 50 },
    type: { type: String, enum: ['shirt', 'pants', 'shoes', 'accessories'], required: true },
    // Sizing matrices mapping exact dimensions in cm to enable AI try-on tension algorithms
    sizes: {
        S: {
            chest: { type: Number, default: 0 },
            waist: { type: Number, default: 0 },
            shoulder: { type: Number, default: 0 },
            hip: { type: Number, default: 0 },
            length: { type: Number, default: 0 },
            inseam: { type: Number, default: 0 }
        },
        M: {
            chest: { type: Number, default: 0 },
            waist: { type: Number, default: 0 },
            shoulder: { type: Number, default: 0 },
            hip: { type: Number, default: 0 },
            length: { type: Number, default: 0 },
            inseam: { type: Number, default: 0 }
        },
        L: {
            chest: { type: Number, default: 0 },
            waist: { type: Number, default: 0 },
            shoulder: { type: Number, default: 0 },
            hip: { type: Number, default: 0 },
            length: { type: Number, default: 0 },
            inseam: { type: Number, default: 0 }
        },
        XL: {
            chest: { type: Number, default: 0 },
            waist: { type: Number, default: 0 },
            shoulder: { type: Number, default: 0 },
            hip: { type: Number, default: 0 },
            length: { type: Number, default: 0 },
            inseam: { type: Number, default: 0 }
        }
    },
    createdAt: { type: Date, default: Date.now }
});

// 3. ANTHROPOMETRIC BODY SCAN SCHEMA
const MeasurementSchema = new mongoose.Schema({
    userId: { type: String, required: true, index: true }, // allow string ids for both mock and real users
    height: { type: Number, required: true }, // in cm
    weight: { type: Number }, // in kg
    age: { type: Number },
    gender: { type: String },
    preferredFit: { type: String, enum: ['Slim', 'Regular', 'Relaxed', 'Oversized'], default: 'Regular' },
    neck: { type: Number, required: true },
    chest: { type: Number, required: true },
    shoulder: { type: Number, required: true },
    waist: { type: Number, required: true },
    hip: { type: Number, required: true },
    armLength: { type: Number, required: true },
    inseam: { type: Number, required: true },
    thigh: { type: Number, required: true },
    wrist: { type: Number, required: true },
    modelConfidenceScore: { type: Number, default: 98.6 },
    chestConfidence: { type: Number, default: 95 },
    waistConfidence: { type: Number, default: 95 },
    hipConfidence: { type: Number, default: 95 },
    shoulderConfidence: { type: Number, default: 95 },
    overallConfidence: { type: Number, default: 95 },
    recommendedSize: { type: String, default: 'M' },
    scanQualityPassed: { type: Boolean, default: true },
    scanQualityRejectionReason: { type: String, default: '' },
    frontImageHash: { type: String }, // references cloud storage photo key / base64
    sideImageHash: { type: String },
    scannedAt: { type: Date, default: Date.now }
});

// 4. ORDER & LOGISTICS SCHEMA
const OrderSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [{
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
        size: { type: String, required: true },
        quantity: { type: Number, required: true },
        priceAtPurchase: { type: Number, required: true }
    }],
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    couponUsed: { type: String },
    shippingAddress: {
        street: { type: String, required: true },
        city: { type: String, required: true },
        postalCode: { type: String, required: true },
        country: { type: String, required: true }
    },
    paymentDetails: {
        gateway: { type: String, default: 'Razorpay' },
        transactionId: { type: String },
        status: { type: String, enum: ['Pending', 'Paid', 'Refunded'], default: 'Pending' }
    },
    trackingStatus: {
        type: String,
        enum: ['placed', 'processing', 'quality_check', 'out_for_delivery', 'delivered'],
        default: 'placed'
    },
    statusHistory: [{
        status: { type: String },
        timestamp: { type: Date, default: Date.now }
    }],
    createdAt: { type: Date, default: Date.now }
});

// 5. CUSTOMER CHAT SCHEMA
const SupportChatSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    messages: [{
        sender: { type: String, enum: ['user', 'agent', 'bot'], required: true },
        content: { type: String, required: true },
        timestamp: { type: Date, default: Date.now }
    }],
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
});

// 6. CMS CONFIGURATION SCHEMA
const CmsConfigSchema = new mongoose.Schema({
    announcement: { type: String, default: "COMPLIMENTARY SHIPPING ACROSS INDIA ON ORDERS OVER ₹1500 — ENTER 'PASTEUR30' FOR 30% OFF" },
    heroTitle: { type: String, default: "THE SHIRT THAT DEFINES YOU" },
    heroSubtitle: { type: String, default: "Modern fits. Premium fabrics. Timeless appeal." },
    heroVideo: { type: String, default: "https://assets.mixkit.co/videos/preview/mixkit-fashion-woman-with-silver-glitter-makeup-40172-large.mp4" },
    heroFallbackImage: { type: String, default: "/hero/hero-1.png" },
    lookbookTitle: { type: String, default: "ATELIER MEMOIRS" },
    lookbookQuote: { type: String, default: "\"Fashion is architecture: it is a matter of proportions.\" — Coco Chanel" },
    couponCode: { type: String, default: "PASTEUR30" },
    couponDiscount: { type: Number, default: 30 },
    aiRuleChestPenalty: { type: Number, default: 4.5 },
    aiRuleShoulderPenalty: { type: Number, default: 6.0 },
    aiConfidenceMultiplier: { type: Number, default: 98.6 }
});

module.exports = {
    User: mongoose.model('User', UserSchema),
    Product: mongoose.model('Product', ProductSchema),
    Measurement: mongoose.model('Measurement', MeasurementSchema),
    Order: mongoose.model('Order', OrderSchema),
    SupportChat: mongoose.model('SupportChat', SupportChatSchema),
    CmsConfig: mongoose.model('CmsConfig', CmsConfigSchema)
};
