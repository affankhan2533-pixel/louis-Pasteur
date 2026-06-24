const nodemailer = require('nodemailer');

// Create transporter using SMTP configuration
const getTransporter = () => {
    const user = process.env.EMAIL_USER || 'welouispasteur@gmail.com';
    const pass = process.env.EMAIL_PASS || '';

    if (!pass) {
        console.log("Nodemailer: EMAIL_PASS is empty. Emails will be logged to console instead of sent.");
        return null;
    }

    return nodemailer.createTransport({
        service: 'gmail',
        auth: { user, pass }
    });
};

/**
 * Sends a welcome email to a newly registered customer
 */
async function sendWelcomeEmail(toEmail, userName) {
    const transporter = getTransporter();
    const subject = "Welcome to Louis Pasteur Atelier";
    const text = `Salutations, ${userName || 'Valued Guest'}.\n\nWelcome to Louis Pasteur Atelier. Your Atelier ID has been successfully created and registered.\n\nYou can now access your personalized AI sizing scanner, log your posture metrics, and purchase from our exclusive men's shirt collections.\n\nWarm regards,\nThe Louis Pasteur Atelier Team`;
    
    const html = `
        <div style="font-family: Garamond, serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #dcdcdc; color: #111;">
            <div style="text-align: center; margin-bottom: 20px;">
                <h2 style="font-size: 24px; letter-spacing: 0.15em; margin: 0; color: #000; text-transform: uppercase;">Louis Pasteur</h2>
                <p style="font-size: 9px; letter-spacing: 0.3em; margin: 5px 0 0 0; color: #888; text-transform: uppercase;">Atelier Paris</p>
            </div>
            <hr style="border: 0; border-top: 1px solid #111; margin: 20px 0;" />
            <p style="font-size: 14px; line-height: 1.6;">Salutations, <strong>${userName || 'Valued Guest'}</strong>.</p>
            <p style="font-size: 13px; line-height: 1.6; color: #333;">Welcome to the Louis Pasteur Atelier circle. Your Atelier ID has been successfully registered under <strong>${toEmail}</strong>.</p>
            <p style="font-size: 13px; line-height: 1.6; color: #333;">Our digital atelier combines classic craftsmanship with precision AI sizing scanner technology to deliver garments calibrated precisely to your anatomical proportions.</p>
            <div style="text-align: center; margin: 30px 0;">
                <a href="http://localhost:3000/login" style="background-color: #111; color: #fff; padding: 12px 24px; text-decoration: none; font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; font-weight: bold; border-radius: 2px;">Enter Atelier Portal</a>
            </div>
            <p style="font-size: 13px; line-height: 1.6; color: #555;">If you have styling or sizing questions, our AI Fashion Advisor is ready to assist you on the website, or you can contact us at <a href="mailto:welouispasteur@gmail.com" style="color: #c5a059; text-decoration: none;">welouispasteur@gmail.com</a>.</p>
            <hr style="border: 0; border-top: 1px solid #eaeaea; margin: 30px 0 20px 0;" />
            <p style="font-size: 10px; text-align: center; color: #888; letter-spacing: 0.1em; text-transform: uppercase;">Louis Pasteur Atelier &copy; ${new Date().getFullYear()}</p>
        </div>
    `;

    if (!transporter) {
        console.log(`[SIMULATED WELCOME EMAIL] Sent to: ${toEmail}\nSubject: ${subject}\nContent: ${text}`);
        return;
    }

    try {
        await transporter.sendMail({
            from: `"Louis Pasteur Atelier" <${process.env.EMAIL_USER || 'welouispasteur@gmail.com'}>`,
            to: toEmail,
            subject,
            text,
            html
        });
        console.log(`Welcome email successfully sent to ${toEmail}`);
    } catch (error) {
        console.error("Nodemailer failed to send welcome email:", error);
    }
}

/**
 * Sends an order confirmation invoice email
 */
async function sendOrderConfirmation(toEmail, orderDetails) {
    const transporter = getTransporter();
    const subject = `Order Confirmation - ${orderDetails.orderId}`;
    const itemsText = orderDetails.items.map(item => `- ${item.name} (${item.size}) x${item.quantity} - ₹${item.priceAtPurchase}`).join('\n');
    const text = `Salutations.\n\nWe have received your order ${orderDetails.orderId} placed on ${orderDetails.date || new Date().toISOString().split('T')[0]}.\n\nOrder Details:\n${itemsText}\n\nTotal Paid: ₹${orderDetails.total}\nShipping Address: ${orderDetails.shippingAddress}\n\nWarm regards,\nThe Louis Pasteur Atelier Team`;

    const itemsHtml = orderDetails.items.map(item => `
        <tr style="border-bottom: 1px solid #eee;">
            <td style="padding: 10px 0; font-size: 13px; color: #333;">${item.name}</td>
            <td style="padding: 10px 0; font-size: 13px; color: #333; text-align: center;">${item.size}</td>
            <td style="padding: 10px 0; font-size: 13px; color: #333; text-align: center;">${item.quantity}</td>
            <td style="padding: 10px 0; font-size: 13px; color: #333; text-align: right;">₹${item.priceAtPurchase}</td>
        </tr>
    `).join('');

    const html = `
        <div style="font-family: Garamond, serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #dcdcdc; color: #111;">
            <div style="text-align: center; margin-bottom: 20px;">
                <h2 style="font-size: 24px; letter-spacing: 0.15em; margin: 0; color: #000; text-transform: uppercase;">Louis Pasteur</h2>
                <p style="font-size: 9px; letter-spacing: 0.3em; margin: 5px 0 0 0; color: #888; text-transform: uppercase;">Atelier Paris</p>
            </div>
            <hr style="border: 0; border-top: 1px solid #111; margin: 20px 0;" />
            <p style="font-size: 14px; line-height: 1.6;">Salutations.</p>
            <p style="font-size: 13px; line-height: 1.6; color: #333;">Thank you for your patronage. We are pleased to confirm receipt of your order <strong>${orderDetails.orderId}</strong>.</p>
            
            <h4 style="font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; color: #c5a059; margin-top: 30px; border-bottom: 1px solid #111; padding-bottom: 5px;">Order Summary</h4>
            <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
                <thead>
                    <tr style="border-bottom: 1px solid #111; text-align: left; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase;">
                        <th style="padding: 8px 0; color: #555;">Item</th>
                        <th style="padding: 8px 0; color: #555; text-align: center;">Size</th>
                        <th style="padding: 8px 0; color: #555; text-align: center;">Qty</th>
                        <th style="padding: 8px 0; color: #555; text-align: right;">Price</th>
                    </tr>
                </thead>
                <tbody>
                    ${itemsHtml}
                </tbody>
            </table>

            <div style="margin-top: 20px; text-align: right; font-size: 14px; font-weight: bold;">
                Total: ₹${orderDetails.total}
            </div>

            <div style="margin-top: 30px; padding: 15px; bg-color: #fafafa; border: 1px solid #eaeaea;">
                <h5 style="margin: 0 0 8px 0; font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; color: #111;">Shipping Coordinates</h5>
                <p style="margin: 0; font-size: 12px; color: #555; line-height: 1.5;">${orderDetails.shippingAddress}</p>
            </div>

            <div style="text-align: center; margin: 30px 0;">
                <a href="http://localhost:3000/orders/track/${orderDetails.orderId}" style="background-color: #111; color: #fff; padding: 12px 24px; text-decoration: none; font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; font-weight: bold; border-radius: 2px;">Track Order Timeline</a>
            </div>

            <hr style="border: 0; border-top: 1px solid #eaeaea; margin: 30px 0 20px 0;" />
            <p style="font-size: 10px; text-align: center; color: #888; letter-spacing: 0.1em; text-transform: uppercase;">Louis Pasteur Atelier &copy; ${new Date().getFullYear()}</p>
        </div>
    `;

    if (!transporter) {
        console.log(`[SIMULATED ORDER CONFIRMATION] Sent to: ${toEmail}\nSubject: ${subject}\nContent:\n${text}`);
        return;
    }

    try {
        await transporter.sendMail({
            from: `"Louis Pasteur Atelier" <${process.env.EMAIL_USER || 'welouispasteur@gmail.com'}>`,
            to: toEmail,
            subject,
            text,
            html
        });
        console.log(`Order confirmation email sent to ${toEmail} for order ${orderDetails.orderId}`);
    } catch (error) {
        console.error("Nodemailer failed to send order confirmation email:", error);
    }
}

/**
 * Sends a tracking status update email
 */
async function sendTrackingUpdateEmail(toEmail, orderId, status) {
    const transporter = getTransporter();
    const statusMap = {
        'placed': 'Placed',
        'processing': 'Processing',
        'quality_check': 'Quality Inspection Complete',
        'out_for_delivery': 'Out for Delivery',
        'delivered': 'Delivered'
    };
    const friendlyStatus = statusMap[status] || status;
    const subject = `Shipping Update - Order ${orderId}`;
    const text = `Salutations.\n\nThe status of your order ${orderId} has been updated to: ${friendlyStatus}.\n\nYou can track details online at http://localhost:3000/orders/track/${orderId}.\n\nWarm regards,\nThe Louis Pasteur Atelier Team`;

    const html = `
        <div style="font-family: Garamond, serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #dcdcdc; color: #111;">
            <div style="text-align: center; margin-bottom: 20px;">
                <h2 style="font-size: 24px; letter-spacing: 0.15em; margin: 0; color: #000; text-transform: uppercase;">Louis Pasteur</h2>
                <p style="font-size: 9px; letter-spacing: 0.3em; margin: 5px 0 0 0; color: #888; text-transform: uppercase;">Atelier Paris</p>
            </div>
            <hr style="border: 0; border-top: 1px solid #111; margin: 20px 0;" />
            <p style="font-size: 14px; line-height: 1.6;">Salutations.</p>
            <p style="font-size: 13px; line-height: 1.6; color: #333;">The logistics coordinates for your order <strong>${orderId}</strong> have progressed.</p>
            <div style="padding: 20px; background-color: #fafafa; border-left: 4px solid #c5a059; margin: 20px 0;">
                <span style="font-size: 9px; letter-spacing: 0.15em; text-transform: uppercase; color: #888; display: block; margin-bottom: 5px;">Current Stage</span>
                <strong style="font-size: 16px; color: #111; text-transform: uppercase;">${friendlyStatus}</strong>
            </div>
            <div style="text-align: center; margin: 30px 0;">
                <a href="http://localhost:3000/orders/track/${orderId}" style="background-color: #111; color: #fff; padding: 12px 24px; text-decoration: none; font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; font-weight: bold; border-radius: 2px;">Track Real-Time Delivery Timeline</a>
            </div>
            <hr style="border: 0; border-top: 1px solid #eaeaea; margin: 30px 0 20px 0;" />
            <p style="font-size: 10px; text-align: center; color: #888; letter-spacing: 0.1em; text-transform: uppercase;">Louis Pasteur Atelier &copy; ${new Date().getFullYear()}</p>
        </div>
    `;

    if (!transporter) {
        console.log(`[SIMULATED STATUS UPDATE EMAIL] Sent to: ${toEmail}\nSubject: ${subject}\nContent: ${text}`);
        return;
    }

    try {
        await transporter.sendMail({
            from: `"Louis Pasteur Atelier" <${process.env.EMAIL_USER || 'welouispasteur@gmail.com'}>`,
            to: toEmail,
            subject,
            text,
            html
        });
        console.log(`Logistics status update email sent to ${toEmail} for order ${orderId}`);
    } catch (error) {
        console.error("Nodemailer failed to send tracking update email:", error);
    }
}

module.exports = {
    sendWelcomeEmail,
    sendOrderConfirmation,
    sendTrackingUpdateEmail
};
