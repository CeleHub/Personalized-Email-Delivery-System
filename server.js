const express = require('express');
const cors = require('cors');
const multer = require('multer');
const nodemailer = require('nodemailer');
const csvParser = require('csv-parser');
const { Readable } = require('stream');
const path = require('path');
const XLSX = require('xlsx');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and JSON body parsing
app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Configure Multer for in-memory file uploads (CSV/Excel)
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
 * Reusable file parser handler for both Excel and CSV files.
 */
const parseFileHandler = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const filename = req.file.originalname.toLowerCase();

  if (filename.endsWith('.xlsx') || filename.endsWith('.xls')) {
    try {
      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      if (workbook.SheetNames.length === 0) {
        return res.status(400).json({ error: 'Excel file has no worksheets.' });
      }
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];

      // Parse sheet to JSON array of arrays to get headers
      const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
      if (rows.length === 0) {
        return res.status(400).json({ error: 'Excel sheet is empty.' });
      }

      // First row contains the column headers
      const headers = rows[0].map(h => String(h).trim()).filter(Boolean);

      // Build records objects list
      const results = [];
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        const record = {};
        let hasData = false;

        headers.forEach((header, colIndex) => {
          const val = row[colIndex] !== undefined ? String(row[colIndex]).trim() : '';
          record[header] = val;
          if (val !== '') {
            hasData = true;
          }
        });

        if (hasData) {
          results.push(record);
        }
      }

      res.json({
        success: true,
        headers,
        records: results,
        count: results.length
      });
    } catch (err) {
      console.error('Excel Parsing Error:', err);
      res.status(500).json({ error: 'Failed to parse Excel file: ' + err.message });
    }
  } else {
    // Treat as CSV by default
    const results = [];
    let headers = [];
    const stream = Readable.from(req.file.buffer.toString('utf-8'));

    stream
      .pipe(csvParser())
      .on('headers', (headerList) => {
        headers = headerList.map(h => h.trim());
      })
      .on('data', (data) => {
        const cleanedData = {};
        let hasData = false;
        Object.keys(data).forEach((key) => {
          const cleanKey = key.trim();
          const cleanVal = data[key] ? data[key].trim() : '';
          cleanedData[cleanKey] = cleanVal;
          if (cleanVal !== '') {
            hasData = true;
          }
        });
        if (hasData) {
          results.push(cleanedData);
        }
      })
      .on('end', () => {
        res.json({
          success: true,
          headers: headers.filter(Boolean),
          records: results,
          count: results.length
        });
      })
      .on('error', (err) => {
        console.error('CSV Parsing Error:', err);
        res.status(500).json({ error: 'Failed to parse CSV file: ' + err.message });
      });
  }
};

/**
 * Routes: POST /api/parse-file and POST /api/parse-csv
 * Uploads a file (CSV/Excel), parses it, and returns headers and records.
 */
app.post('/api/parse-file', upload.single('file'), parseFileHandler);
app.post('/api/parse-csv', upload.single('file'), parseFileHandler);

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
