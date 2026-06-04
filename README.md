# Personalized Email Delivery System

A secure, local, light client-server web dashboard to parse personal contact files (CSV/Excel), build dynamic email templates, and broadcast personalized emails via SMTP.

The system is designed with **privacy and speed** in mind: your SMTP credentials and recipient details stay completely on your machine. Files are parsed in-memory and SMTP connections are established locally from your Node server.

---

## 🚀 Key Features

*   **Secure SMTP Config:** Save and verify credentials directly from the sidebar. Includes password visibility toggle and persistent local storage caching.
*   **Drag-and-Drop Ingestion:** Supports both `.csv` and Excel (`.xlsx`, `.xls`) files. Features an in-memory parser (no temp files saved to disk) and an auto-updating 5-row preview.
*   **Template Composer:** Inject placeholders (e.g., `{{First Name}}`) at the cursor position using column header buttons. Supports both **HTML** and **Plain Text** email formats.
*   **Live Preview & Pagination:** Interactively preview personalized emails for each row in your dataset before initiating the broadcast.
*   **Delivery Control Center:**
    *   Throttling delay slider (seconds) to prevent SMTP rate-limiting or spam blocks.
    *   Real-time progress indicators: sent, failed, pending counts, and progress bar.
    *   Queue controls: **Start**, **Pause**, and **Reset** delivery.
*   **System Delivery Log:** Detailed, color-coded terminal-style console on the dashboard for real-time operation and SMTP troubleshooting logs.

---

## 🛠️ Technology Stack

*   **Frontend:** HTML5 (Semantic Structure), CSS3 (Modern Glassmorphism design tokens), Vanilla Javascript.
*   **Backend:** Node.js, Express.
*   **Core Libraries:**
    *   `nodemailer` - SMTP connection management and email delivery.
    *   `multer` - Streaming multipart/form-data files.
    *   `csv-parser` - Streaming CSV text conversion.
    *   `xlsx` (SheetJS) - Excel workbook decoder.
    *   `cors` - Cross-Origin Resource Sharing.

---

## 📁 Repository Structure

```
Personalized Email Delivery System/
├── README.md             # Setup guide and documentation (this file)
├── package.json          # Node project configurations & scripts
├── server.js             # Express API server (SMTP and parser endpoints)
├── mock_recipients.csv   # Mock personalizations database for testing
├── public/               # Static web frontend assets
│   ├── index.html        # App layout and dashboard views
│   ├── styles.css        # Premium dark-mode stylesheet
│   └── app.js            # Frontend state, event handlers, and delivery queue
└── docs/                 # Detailed system architecture deep-dives
    ├── architecture.md   # Overall design layout & UML flowcharts
    ├── backend.md        # Node/Express architecture
    └── frontend.md       # State managers and loop routines
```

---

## ⚙️ Setup & Installation

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed (version 14.x or higher recommended).

### 1. Clone & Navigate
```bash
cd "Personalized Email Delivery System"
```

### 2. Install Dependencies
Install all the required NPM modules listed in `package.json`:
```bash
npm install
```

### 3. Launch Server
Start the local Express server:
```bash
npm start
```
The server will boot on **http://localhost:3000**.

---

## 📖 Guided Usage Workflow

1.  **Configure SMTP (Left Sidebar):**
    *   Enter your SMTP Host (e.g., `smtp.gmail.com` for Gmail, `smtp.mail.yahoo.com` for Yahoo).
    *   Enter the Port (e.g., `587` for STARTTLS, or `465` for SSL/TLS).
    *   Provide your Username and Password/App Token.
        > 💡 **Tip for Gmail users:** Standard passwords will block connection. Enable 2-Factor Authentication (2FA) on your Google account and generate an **App Password** to use here.
    *   Click **Test Connection** to check connectivity. Once verified, click **Save Settings** to persist the config.
2.  **Upload Recipient File (Step 1):**
    *   Drag and drop `mock_recipients.csv` (or your own spreadsheet) into the dropzone.
    *   The app will display the headers and the first 5 records as validation.
3.  **Compose Template (Step 2):**
    *   Type your Subject and Body text.
    *   Click the dynamic **Placeholder Tags** buttons (generated from your file headers) to insert fields like `{{First Name}}` or `{{TicketCode}}` right at your text cursor.
    *   Choose between **HTML** or **Plain Text** formats.
4.  **Preview and Broadcast (Step 3):**
    *   Map the column containing your recipient emails (the dropdown auto-detects `Email` names).
    *   Use the **Live Preview** pager to cycles through records, rendering actual personalized results.
    *   Set your **Throttling Delay** (default `2` seconds is highly recommended for basic servers).
    *   Click **Start Broadcast**. Watch progress updates and track individual delivery statuses in the **System Delivery Log** below.

---

## 🛡️ Security Considerations

*   **Local Processing:** Since the application runs completely on `localhost`, SMTP details are never uploaded to a third-party cloud.
*   **In-Memory Storage:** The backend utilizes Multer's RAM buffer storage. Recipient spreadsheets are processed directly in-memory and are never stored, written, or cached on the disk.
*   **Client-Side Cache:** SMTP settings are cached in browser `localStorage` solely for convenience. They can be deleted instantly by clearing your browser cache.
