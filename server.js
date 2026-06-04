const express = require('express');
const cors = require('cors');
const multer = require('multer');
const nodemailer = require('nodemailer');
const csvParser = require('csv-parser');
const { Readable } = require('stream');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and JSON body parsing
app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Configure Multer for in-memory CSV file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // limit 5MB
});

/**
 * Route: POST /api/test-connection
 * Verifies SMTP credentials by attempting to verify connection with a test transport.
 */
app.post('/api/test-connection', async (req, res) => {
  const { host, port, secure, user, pass } = req.body;

  if (!host || !port || !user || !pass) {
    return res.status(400).json({ error: 'Missing SMTP credentials' });
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(port),
      secure: secure === true || secure === 'true',
      auth: {
        user,
        pass
      },
      // Timeout settings so it doesn't hang forever
      connectionTimeout: 10000,
      greetingTimeout: 10000
    });

    await transporter.verify();
    res.json({ success: true, message: 'SMTP Connection successful!' });
  } catch (error) {
    console.error('SMTP Connection Test Error:', error);
    res.status(500).json({
      error: error.message || 'SMTP Connection failed'
    });
  }
});

/**
 * Route: POST /api/parse-csv
 * Uploads a CSV file, parses it, and returns headers and records.
 */
app.post('/api/parse-csv', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const results = [];
  let headers = [];

  const stream = Readable.from(req.file.buffer.toString('utf-8'));

  stream
    .pipe(csvParser())
    .on('headers', (headerList) => {
      headers = headerList.map(h => h.trim());
    })
    .on('data', (data) => {
      // Trim keys and values
      const cleanedData = {};
      Object.keys(data).forEach((key) => {
        cleanedData[key.trim()] = data[key] ? data[key].trim() : '';
      });
      results.push(cleanedData);
    })
    .on('end', () => {
      res.json({
        success: true,
        headers,
        records: results,
        count: results.length
      });
    })
    .on('error', (err) => {
      console.error('CSV Parsing Error:', err);
      res.status(500).json({ error: 'Failed to parse CSV file: ' + err.message });
    });
});

/**
 * Route: POST /api/send-email
 * Sends a single personalized email.
 */
app.post('/api/send-email', async (req, res) => {
  const { smtpConfig, to, from, subject, body, isHtml } = req.body;

  if (!smtpConfig || !to || !subject || !body) {
    return res.status(400).json({ error: 'Missing required sending parameters' });
  }

  const { host, port, secure, user, pass } = smtpConfig;
  if (!host || !port || !user || !pass) {
    return res.status(400).json({ error: 'Missing SMTP credentials in smtpConfig' });
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(port),
      secure: secure === true || secure === 'true',
      auth: {
        user,
        pass
      }
    });

    const mailOptions = {
      from: from || user,
      to,
      subject,
      [isHtml ? 'html' : 'text']: body
    };

    const info = await transporter.sendMail(mailOptions);
    res.json({
      success: true,
      messageId: info.messageId,
      response: info.response
    });
  } catch (error) {
    console.error('Email Send Error:', error);
    res.status(500).json({
      error: error.message || 'Failed to send email'
    });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
