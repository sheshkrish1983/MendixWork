
require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors()); // Allow frontend to call

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.siemens.com',
    port: parseInt(process.env.SMTP_PORT || '25'),
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
    // Sometimes needed for self-signed certs or internal relays
    tls: {
        rejectUnauthorized: false
    }
});

app.post('/api/send-email', async (req, res) => {
    const { to, subject, body } = req.body;

    // Override 'to' with hardcoded recipient for safety/request
    const RECIPIENT = 'sheshadri.krishnamurthy.ext@siemens.com';

    console.log(`[EMAIL] Attempting sends to ${RECIPIENT}...`);

    try {
        const info = await transporter.sendMail({
            from: process.env.SMTP_FROM || 'sopitmendix-support.us@siemens.com',
            to: RECIPIENT,
            subject: subject,
            text: body, // Plain text body
            html: `<p style="font-family: Arial, sans-serif;">${body.replace(/\n/g, '<br>')}</p>` // Simple HTML
        });

        console.log('[EMAIL] Sent: %s', info.messageId);
        res.status(200).json({ success: true, messageId: info.messageId });
    } catch (error) {
        console.error('[EMAIL] Error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

const PORT = 3001;
app.listen(PORT, (err) => {
    if (err) console.error('Failed to start server:', err);
    console.log(`Server running on http://localhost:${PORT}`);
});
