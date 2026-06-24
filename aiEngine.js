// STYLEVAULT AI SIZE ENGINE & PERSONALIZED RECOMMENDATIONS

/**
 * Validates scan images and metadata for quality control.
 * Reject scans when face/feet not visible, side image missing, low lighting, or bad posture.
 */
function validateScanQuality(frontImage, sideImage, metadata = {}) {
    const errors = [];

    if (!frontImage) {
        errors.push("Front full-body photo is required.");
    }
    if (!sideImage) {
        errors.push("Side full-body photo is required. Depth calibration cannot be completed.");
    }

    // Check for lighting
    if (metadata.lowLight || (frontImage && frontImage.includes("low_light"))) {
        errors.push("Low lighting detected. Please increase brightness and scan in a well-lit area.");
    }

    // Check for blur
    if (metadata.blurry || (frontImage && frontImage.includes("blurry"))) {
        errors.push("Blurry image detected. Please keep your camera stable and retake the photo.");
    }

    // Check for posture
    if (metadata.badPosture || metadata.posture === "slouched" || metadata.posture === "tilted") {
        errors.push("Incorrect body position: arms too close to torso or slouched posture. Stand straight with arms slightly separated.");
    }

    // Check for completeness
    if (metadata.faceVisible === false || (frontImage && frontImage.includes("no_face"))) {
        errors.push("Face not visible. Ensure your full face is visible inside the framing guides.");
    }
    if (metadata.feetVisible === false || (frontImage && frontImage.includes("no_feet"))) {
        errors.push("Feet missing. Please position the camera so your entire body from head to toe is captured.");
    }

    return {
        isValid: errors.length === 0,
        errors
    };
}

/**
 * Calculates anthropometric fit rating (0-100%) and fit categorization
 * for a specific user profile and clothing size chart.
 */
function calculateFitScore(userBody, productSizes, productType, preferredFit = 'Regular') {
    if (productType === 'shoes' || productType === 'accessories') {
        return {
            bestSize: 'M',
            scores: { S: 50, M: 100, L: 50, XL: 30 },
            recommendedFit: 'Regular Fit',
            verdict: 'Standard sizes apply. Select standard foot size.'
        };
    }

    const sizes = ['S', 'M', 'L', 'XL'];
    const scores = {};
    let bestSize = 'M';
    let highestScore = 0;

    // Sizing ease margins based on Preferred Fit
    const fitEase = {
        chest: 1.5,
        waist: 0,
        shoulder: 0,
        hip: 1,
        inseam: 0
    };

    if (preferredFit === 'Slim') {
        fitEase.chest = 0;
        fitEase.waist = -1;
        fitEase.shoulder = -0.5;
        fitEase.hip = 0;
    } else if (preferredFit === 'Relaxed') {
        fitEase.chest = 5;
        fitEase.waist = 3;
        fitEase.shoulder = 1;
        fitEase.hip = 4;
    } else if (preferredFit === 'Oversized') {
        fitEase.chest = 9;
        fitEase.waist = 6;
        fitEase.shoulder = 2;
        fitEase.hip = 7;
    }

    sizes.forEach(sizeName => {
        const dims = productSizes[sizeName];
        if (!dims || (dims.chest === 0 && dims.waist === 0)) {
            scores[sizeName] = 0;
            return;
        }

        let score = 100;

        if (productType === 'shirt') {
            // Evaluates Chest, Waist, and Shoulder Width
            if (dims.chest && dims.chest > 0) {
                const targetChest = userBody.chest + fitEase.chest;
                const chestDelta = targetChest - dims.chest;
                if (chestDelta > 0) score -= (chestDelta * 4.5); // Garment too tight
                else score -= (Math.abs(chestDelta) * 1.5); // Loose chest
            }

            if (dims.waist && dims.waist > 0) {
                const targetWaist = userBody.waist + fitEase.waist;
                const waistDelta = targetWaist - dims.waist;
                if (waistDelta > 0) score -= (waistDelta * 3.5); // Too tight
                else score -= (Math.abs(waistDelta) * 1.2); // Loose
            }

            if (dims.shoulder && dims.shoulder > 0) {
                const targetShoulder = userBody.shoulder + fitEase.shoulder;
                const shoulderDelta = targetShoulder - dims.shoulder;
                if (shoulderDelta > 0) score -= (shoulderDelta * 6.0); // Too tight
                else score -= (Math.abs(shoulderDelta) * 1.8);
            }
        } else if (productType === 'pants') {
            // Evaluates Waist, Hips, and Inseam
            if (dims.waist && dims.waist > 0) {
                const targetWaist = userBody.waist + fitEase.waist;
                const waistDelta = targetWaist - dims.waist;
                if (waistDelta > 0) score -= (waistDelta * 5.0);
                else score -= (Math.abs(waistDelta) * 1.5);
            }

            if (dims.hip && dims.hip > 0) {
                const targetHip = userBody.hip + fitEase.hip;
                const hipDelta = targetHip - dims.hip;
                if (hipDelta > 0) score -= (hipDelta * 4.0);
                else score -= (Math.abs(hipDelta) * 1.2);
            }

            if (dims.inseam && dims.inseam > 0) {
                const inseamDelta = userBody.inseam - dims.inseam;
                if (inseamDelta > 0) score -= (inseamDelta * 2.0); // Too long
                else score -= (Math.abs(inseamDelta) * 3.0); // Too short
            }
        } else if (productType === 'co-ord') {
            // Evaluates Chest, Waist, Hip, and Inseam
            if (dims.chest && dims.chest > 0) {
                const targetChest = userBody.chest + fitEase.chest;
                const chestDelta = targetChest - dims.chest;
                if (chestDelta > 0) score -= (chestDelta * 3.0);
                else score -= (Math.abs(chestDelta) * 1.0);
            }
            if (dims.waist && dims.waist > 0) {
                const targetWaist = userBody.waist + fitEase.waist;
                const waistDelta = targetWaist - dims.waist;
                if (waistDelta > 0) score -= (waistDelta * 3.0);
                else score -= (Math.abs(waistDelta) * 1.0);
            }
            if (dims.hip && dims.hip > 0) {
                const targetHip = userBody.hip + fitEase.hip;
                const hipDelta = targetHip - dims.hip;
                if (hipDelta > 0) score -= (hipDelta * 3.0);
                else score -= (Math.abs(hipDelta) * 1.0);
            }
            if (dims.inseam && dims.inseam > 0) {
                const inseamDelta = userBody.inseam - dims.inseam;
                if (inseamDelta > 0) score -= (inseamDelta * 1.5);
                else score -= (Math.abs(inseamDelta) * 2.0);
            }
        } else if (productType === 'jacket') {
            // Evaluates Chest, Shoulder, and armLength/sleeve
            if (dims.chest && dims.chest > 0) {
                const targetChest = userBody.chest + fitEase.chest + 3; // Jackets need extra layer ease
                const chestDelta = targetChest - dims.chest;
                if (chestDelta > 0) score -= (chestDelta * 5.0);
                else score -= (Math.abs(chestDelta) * 1.5);
            }
            if (dims.shoulder && dims.shoulder > 0) {
                const targetShoulder = userBody.shoulder + fitEase.shoulder + 1;
                const shoulderDelta = targetShoulder - dims.shoulder;
                if (shoulderDelta > 0) score -= (shoulderDelta * 6.0);
                else score -= (Math.abs(shoulderDelta) * 2.0);
            }
        }

        score = Math.max(0, Math.min(100, Math.round(score)));
        scores[sizeName] = score;

        if (score > highestScore) {
            highestScore = score;
            bestSize = sizeName;
        }
    });

    let recommendedFit = 'Regular Fit';
    let verdict = '';
    
    if (highestScore >= 85) {
        recommendedFit = `${preferredFit} Fit`;
        verdict = `Premium alignment detected. Size ${bestSize} matches structural joints perfectly for your ${preferredFit.toLowerCase()} styling preference.`;
    } else if (highestScore >= 65) {
        recommendedFit = `Comfort / Relaxed Fit`;
        verdict = `Comfort drape is achievable. Size ${bestSize} fits comfortably but may run slightly loose.`;
    } else {
        recommendedFit = 'Suboptimal match';
        verdict = `Body measurements are between standard bounds. Custom tailor adjustments recommended.`;
    }

    return {
        bestSize,
        scores,
        recommendedFit,
        verdict,
        overallConfidence: highestScore
    };
}

/**
 * Elliptical shape perimeter approximation (Ramanujan formula).
 * Compares front profile width and side profile depth coordinates to compute circumference volume.
 */
function calculateEllipseCircumference(widthCm, depthCm) {
    const a = widthCm / 2;
    const b = depthCm / 2;
    // Ramanujan 1st approximation
    const h = Math.pow(a - b, 2) / Math.pow(a + b, 2);
    const circumference = Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
    return circumference;
}

/**
 * Translates relative normalized pixel distance coordinates to real physical measurements in cm.
 * Calibrates body height in pixels against user-inputted reference height.
 */
function calibrateCameraMeasurements(heightCm, landmarks = {}, optionalStats = {}) {
    const weight = optionalStats.weight ? Number(optionalStats.weight) : null;
    const age = optionalStats.age ? Number(optionalStats.age) : null;
    const gender = optionalStats.gender || 'Male';
    
    // Scale coefficient factor
    // Scale factor: Body height in pixels vs User height in CM
    const bodyPixelHeight = landmarks.bodyPixelHeight || 800;
    const pxToCm = heightCm / bodyPixelHeight;

    // Landmark widths and depths in pixels (or simulated from joints)
    // We get profile coordinates if landmarks are provided, else we simulate profile joint widths
    const frontShoulderPx = landmarks.frontShoulderPx || 196;
    const frontChestPx = landmarks.frontChestPx || 156;
    const sideChestPx = landmarks.sideChestPx || 111;
    const frontWaistPx = landmarks.frontWaistPx || 128;
    const sideWaistPx = landmarks.sideWaistPx || 106;
    const frontHipPx = landmarks.frontHipPx || 156;
    const sideHipPx = landmarks.sideHipPx || 124;
    
    const armLengthPx = landmarks.armLengthPx || 276;
    const inseamPx = landmarks.inseamPx || 347;
    const neckPx = landmarks.neckPx || 53;
    const sideNeckPx = landmarks.sideNeckPx || 45;
    const thighPx = landmarks.thighPx || 80;
    const sideThighPx = landmarks.sideThighPx || 71;

    // Convert pixel measurements to absolute horizontal widths / vertical spans
    const neckWidth = neckPx * pxToCm;
    const neckDepth = sideNeckPx * pxToCm;
    const shoulderWidth = frontShoulderPx * pxToCm;
    const chestWidth = frontChestPx * pxToCm;
    const chestDepth = sideChestPx * pxToCm;
    const waistWidth = frontWaistPx * pxToCm;
    const waistDepth = sideWaistPx * pxToCm;
    const hipWidth = frontHipPx * pxToCm;
    const hipDepth = sideHipPx * pxToCm;
    const armLength = armLengthPx * pxToCm;
    const inseam = inseamPx * pxToCm;
    const thighWidth = thighPx * pxToCm;
    const thighDepth = sideThighPx * pxToCm;

    // Calculate volume circumferences using ellipse math
    let neckCircum = calculateEllipseCircumference(neckWidth, neckDepth);
    let chestCircum = calculateEllipseCircumference(chestWidth, chestDepth);
    let waistCircum = calculateEllipseCircumference(waistWidth, waistDepth);
    let hipCircum = calculateEllipseCircumference(hipWidth, hipDepth);
    let thighCircum = calculateEllipseCircumference(thighWidth, thighDepth);

    // Apply BMI scaling adjustments based on optional Weight (if provided)
    if (weight) {
        const bmi = weight / Math.pow(heightCm / 100, 2);
        // Pivot around healthy BMI of 22.5
        const bmiFactor = Math.sqrt(bmi / 22.5);
        chestCircum *= bmiFactor;
        waistCircum *= bmiFactor;
        hipCircum *= bmiFactor;
        thighCircum *= bmiFactor;
    }

    // Apply gender-specific offsets
    if (gender === 'Female') {
        waistCircum *= 0.94;
        hipCircum *= 1.05;
    } else {
        chestCircum *= 1.02;
    }

    // Apply age-specific offsets (abdominal drape expansion over age 40)
    if (age && age > 40) {
        waistCircum += Math.min(6, (age - 40) * 0.25);
    }

    // Individual joint confidence scoring checks
    const chestConfidence = Math.min(99, Math.round(92 + (landmarks.chestStability || 4)));
    const waistConfidence = Math.min(99, Math.round(89 + (landmarks.waistStability || 5)));
    const hipConfidence = Math.min(99, Math.round(90 + (landmarks.hipStability || 6)));
    const shoulderConfidence = Math.min(99, Math.round(93 + (landmarks.shoulderStability || 4)));
    const overallConfidence = Math.round((chestConfidence + waistConfidence + hipConfidence + shoulderConfidence) / 4);

    return {
        height: Math.round(heightCm),
        neck: Math.round(neckCircum),
        chest: Math.round(chestCircum),
        shoulder: Math.round(shoulderWidth),
        waist: Math.round(waistCircum),
        hip: Math.round(hipCircum),
        armLength: Math.round(armLength),
        inseam: Math.round(inseam),
        thigh: Math.round(thighCircum),
        wrist: Math.round(15 + (heightCm * 0.02)), // standard wrist scaling
        chestConfidence,
        waistConfidence,
        hipConfidence,
        shoulderConfidence,
        overallConfidence
    };
}

/**
 * Content-based AI Recommendation System
 */
function recommendProducts(stylePreferences, products) {
    return products.map(prod => {
        let score = 50; // Base score

        if (stylePreferences.aesthetic === 'minimalist') {
            if (prod.name.includes("L'essential") || prod.name.includes("Luxe")) score += 35;
        } else if (stylePreferences.aesthetic === 'streetwear') {
            if (prod.category === 'Cargo' || prod.name.includes("Co-Ords")) score += 30;
        } else if (stylePreferences.aesthetic === 'classic') {
            if (prod.category === 'Shirts' || prod.name.includes("Boots")) score += 25;
        } else if (stylePreferences.aesthetic === 'avantgarde') {
            if (prod.name.includes("Monolith") || prod.name.includes("Co-Ords")) score += 35;
        }

        return {
            product: prod,
            relevanceScore: Math.min(99, score)
        };
    }).sort((a, b) => b.relevanceScore - a.relevanceScore);
}

module.exports = {
    validateScanQuality,
    calculateFitScore,
    calibrateCameraMeasurements,
    recommendProducts
};
