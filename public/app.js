// Application State
const state = {
  smtpConfig: null,
  csvData: {
    headers: [],
    records: [],
    count: 0
  },
  subjectTemplate: '',
  bodyTemplate: '',
  bodyFormat: 'html', // 'html' or 'text'
  emailColumn: '',
  previewIndex: 0,
  
  // Broadcast Control State
  broadcastStatus: 'idle', // 'idle', 'sending', 'paused', 'completed'
  broadcastProgress: {
    success: 0,
    error: 0,
    current: 0,
    total: 0
  },
  lastActiveInput: null, // Track last focused input for placeholder insertion
  timerId: null
};

// API Base URL (same host)
const API_BASE = '';

// DOM Elements
const elements = {
  // SMTP Config
  smtpForm: document.getElementById('smtp-form'),
  smtpHost: document.getElementById('smtp-host'),
  smtpPort: document.getElementById('smtp-port'),
  smtpSecure: document.getElementById('smtp-secure'),
  smtpUser: document.getElementById('smtp-user'),
  smtpPass: document.getElementById('smtp-pass'),
  smtpFrom: document.getElementById('smtp-from'),
  smtpStatusBadge: document.getElementById('smtp-status-badge'),
  btnTestSmtp: document.getElementById('btn-test-smtp'),
  btnSaveSmtp: document.getElementById('btn-save-smtp'),
  togglePasswordBtn: document.getElementById('toggle-password'),
  
  // Navigation
  stepItems: document.querySelectorAll('.step-item'),
  wizardPanes: document.querySelectorAll('.wizard-pane'),
  
  // Step 1: Data Source
  csvDropzone: document.getElementById('csv-dropzone'),
  csvFileInput: document.getElementById('csv-file-input'),
  csvPreviewSection: document.getElementById('csv-preview-section'),
  csvRecordCount: document.getElementById('csv-record-count'),
  csvTableHeaders: document.getElementById('csv-table-headers'),
  csvTableBody: document.getElementById('csv-table-body'),
  btnRemoveCsv: document.getElementById('btn-remove-csv'),
  btnToStep2: document.getElementById('btn-to-step-2'),
  
  // Step 2: Composer
  placeholderTags: document.getElementById('placeholder-tags'),
  templateSubject: document.getElementById('template-subject'),
  templateBody: document.getElementById('template-body'),
  bodyFormatRadios: document.getElementsByName('body-format'),
  btnBackToStep1: document.getElementById('btn-back-to-step-1'),
  btnToStep3: document.getElementById('btn-to-step-3'),
  
  // Step 3: Broadcast & Preview
  broadcastStatusBadge: document.getElementById('broadcast-status-badge'),
  emailColumnSelect: document.getElementById('email-column-select'),
  deliveryDelay: document.getElementById('delivery-delay'),
  progressRatio: document.getElementById('progress-ratio'),
  progressBarFill: document.getElementById('progress-bar-fill'),
  statSuccessCount: document.getElementById('stat-success-count'),
  statErrorCount: document.getElementById('stat-error-count'),
  statPendingCount: document.getElementById('stat-pending-count'),
  btnStartBroadcast: document.getElementById('btn-start-broadcast'),
  btnPauseBroadcast: document.getElementById('btn-pause-broadcast'),
  btnResetBroadcast: document.getElementById('btn-reset-broadcast'),
  btnBackToStep2: document.getElementById('btn-back-to-step-2'),
  
  // Preview
  btnPrevPreview: document.getElementById('btn-prev-preview'),
  btnNextPreview: document.getElementById('btn-next-preview'),
  previewIndexLabel: document.getElementById('preview-index-label'),
  previewToEmail: document.getElementById('preview-to-email'),
  previewSubject: document.getElementById('preview-subject'),
  previewBody: document.getElementById('preview-body'),
  
  // Logs
  systemLogs: document.getElementById('system-logs'),
  btnClearLogs: document.getElementById('btn-clear-logs')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  loadSmtpFromStorage();
  setupEventListeners();
  addLog('System ready.', 'system');
});

// Logging Helper
function addLog(message, type = 'system') {
  const timestamp = new Date().toLocaleTimeString();
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.textContent = `[${timestamp}] ${message}`;
  elements.systemLogs.appendChild(entry);
  elements.systemLogs.scrollTop = elements.systemLogs.scrollHeight;
}

// ----------------------------------------------------
// SMTP CONFIGURATION PORTION
// ----------------------------------------------------

function loadSmtpFromStorage() {
  const cached = localStorage.getItem('smtp_config');
  if (cached) {
    try {
      const config = JSON.parse(cached);
      state.smtpConfig = config;
      
      elements.smtpHost.value = config.host || '';
      elements.smtpPort.value = config.port || '';
      elements.smtpSecure.checked = config.secure === true;
      elements.smtpUser.value = config.user || '';
      elements.smtpPass.value = config.pass || '';
      elements.smtpFrom.value = config.from || '';
      
      elements.smtpStatusBadge.textContent = 'Configured';
      elements.smtpStatusBadge.className = 'badge badge-success';
      addLog('SMTP configurations loaded from local storage.');
    } catch (e) {
      console.error('Failed to parse cached SMTP config', e);
    }
  }
}

function saveSmtpToStorage() {
  const config = {
    host: elements.smtpHost.value.trim(),
    port: parseInt(elements.smtpPort.value.trim()),
    secure: elements.smtpSecure.checked,
    user: elements.smtpUser.value.trim(),
    pass: elements.smtpPass.value,
    from: elements.smtpFrom.value.trim()
  };
  
  if (!config.host || !config.port || !config.user || !config.pass) {
    addLog('SMTP Settings cannot be saved: missing fields.', 'error');
    alert('Please fill out all required SMTP fields.');
    return false;
  }
  
  state.smtpConfig = config;
  localStorage.setItem('smtp_config', JSON.stringify(config));
  
  elements.smtpStatusBadge.textContent = 'Configured';
  elements.smtpStatusBadge.className = 'badge badge-success';
  addLog('SMTP Configuration saved successfully.');
  return true;
}

// SMTP Test Connection
async function testSmtpConnection() {
  const host = elements.smtpHost.value.trim();
  const port = elements.smtpPort.value.trim();
  const secure = elements.smtpSecure.checked;
  const user = elements.smtpUser.value.trim();
  const pass = elements.smtpPass.value;

  if (!host || !port || !user || !pass) {
    alert('Please fill host, port, username and password before testing.');
    return;
  }

  elements.smtpStatusBadge.textContent = 'Testing...';
  elements.smtpStatusBadge.className = 'badge badge-warning';
  elements.btnTestSmtp.disabled = true;
  addLog(`Testing SMTP Connection to ${host}:${port}...`, 'info');

  try {
    const response = await fetch(`${API_BASE}/api/test-connection`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host, port, secure, user, pass })
    });

    const result = await response.json();
    if (response.ok && result.success) {
      elements.smtpStatusBadge.textContent = 'Connected';
      elements.smtpStatusBadge.className = 'badge badge-success';
      addLog('SMTP Verification Successful!', 'success');
      alert('SMTP Connection successful!');
    } else {
      elements.smtpStatusBadge.textContent = 'Failed';
      elements.smtpStatusBadge.className = 'badge badge-warning';
      addLog(`SMTP Verification Failed: ${result.error}`, 'error');
      alert(`SMTP connection failed: ${result.error}`);
    }
  } catch (err) {
    elements.smtpStatusBadge.textContent = 'Failed';
    elements.smtpStatusBadge.className = 'badge badge-warning';
    addLog(`SMTP Verification Network Error: ${err.message}`, 'error');
    alert(`Failed to test connection: ${err.message}`);
  } finally {
    elements.btnTestSmtp.disabled = false;
  }
}

// ----------------------------------------------------
// NAVIGATION WIZARD
// ----------------------------------------------------

function navigateToStep(stepNum) {
  // Prevent navigating ahead if requirements aren't met
  if (stepNum > 1 && state.csvData.records.length === 0) {
    addLog('Cannot proceed. Please upload and parse a file first.', 'error');
    return;
  }
  
  // Set navbar state
  elements.stepItems.forEach(item => {
    const itemStep = parseInt(item.getAttribute('data-step'));
    item.classList.remove('active', 'completed');
    if (itemStep === stepNum) {
      item.classList.add('active');
    } else if (itemStep < stepNum) {
      item.classList.add('completed');
    }
  });

  // Switch panes
  elements.wizardPanes.forEach(pane => {
    pane.classList.remove('active');
    if (pane.id === `step-${stepNum}`) {
      pane.classList.add('active');
    }
  });

  // Trigger preview update if going to step 3
  if (stepNum === 3) {
    updatePreview();
  }
  
  addLog(`Navigated to Step ${stepNum}.`);
}

// ----------------------------------------------------
// STEP 1: CSV DATA SOURCE
// ----------------------------------------------------

async function handleCSVFile(file) {
  if (!file) return;
  const filename = file.name.toLowerCase();
  const isCsv = filename.endsWith('.csv');
  const isExcel = filename.endsWith('.xlsx') || filename.endsWith('.xls');

  if (!isCsv && !isExcel) {
    alert('Please upload a valid CSV or Excel file.');
    return;
  }

  const fileType = isCsv ? 'CSV' : 'Excel';
  addLog(`Parsing ${fileType} File: ${file.name} (${(file.size / 1024).toFixed(1)} KB)...`, 'info');
  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await fetch(`${API_BASE}/api/parse-file`, {
      method: 'POST',
      body: formData
    });

    const result = await response.json();
    if (response.ok && result.success) {
      state.csvData.headers = result.headers;
      state.csvData.records = result.records;
      state.csvData.count = result.count;
      
      addLog(`${fileType} Parsed. Headers: [${result.headers.join(', ')}]. Records: ${result.count}`, 'success');
      
      renderCSVPreview();
      renderPlaceholderTags();
      populateEmailColumnSelector();
      
      // Enable next step
      elements.btnToStep2.disabled = false;
      elements.btnToStep3.disabled = false; // Allow going direct
      
    } else {
      addLog(`File parsing failed: ${result.error}`, 'error');
      alert(`Failed to parse file: ${result.error}`);
    }
  } catch (err) {
    addLog(`File network error: ${err.message}`, 'error');
    alert(`Error sending file to server: ${err.message}`);
  }
}

function renderCSVPreview() {
  elements.csvRecordCount.textContent = state.csvData.count;
  
  // Headers
  elements.csvTableHeaders.innerHTML = '';
  state.csvData.headers.forEach(header => {
    const th = document.createElement('th');
    th.textContent = header;
    elements.csvTableHeaders.appendChild(th);
  });
  
  // Body (show max 5 rows for preview)
  elements.csvTableBody.innerHTML = '';
  const rowsToShow = state.csvData.records.slice(0, 5);
  rowsToShow.forEach(row => {
    const tr = document.createElement('tr');
    state.csvData.headers.forEach(header => {
      const td = document.createElement('td');
      td.textContent = row[header] || '';
      tr.appendChild(td);
    });
    elements.csvTableBody.appendChild(tr);
  });
  
  elements.csvPreviewSection.classList.remove('hidden');
}

function removeCSV() {
  state.csvData = { headers: [], records: [], count: 0 };
  elements.csvPreviewSection.classList.add('hidden');
  elements.csvTableHeaders.innerHTML = '';
  elements.csvTableBody.innerHTML = '';
  elements.btnToStep2.disabled = true;
  elements.btnToStep3.disabled = true;
  
  elements.placeholderTags.innerHTML = '<span class="empty-placeholder-msg">Upload a file to view placeholders.</span>';
  elements.emailColumnSelect.innerHTML = '<option value="" disabled selected>-- Select Header --</option>';
  
  addLog('File removed.');
}

// ----------------------------------------------------
// STEP 2: TEMPLATE COMPOSER
// ----------------------------------------------------

function renderPlaceholderTags() {
  elements.placeholderTags.innerHTML = '';
  if (state.csvData.headers.length === 0) {
    elements.placeholderTags.innerHTML = '<span class="empty-placeholder-msg">Upload a file to view placeholders.</span>';
    return;
  }
  
  state.csvData.headers.forEach(header => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tag-btn';
    btn.textContent = `{{${header}}}`;
    btn.addEventListener('click', () => insertPlaceholder(header));
    elements.placeholderTags.appendChild(btn);
  });
}

function insertPlaceholder(header) {
  const placeholder = `{{${header}}}`;
  const input = state.lastActiveInput || elements.templateBody;
  
  const start = input.selectionStart;
  const end = input.selectionEnd;
  const text = input.value;
  
  input.value = text.substring(0, start) + placeholder + text.substring(end);
  input.focus();
  input.selectionStart = input.selectionEnd = start + placeholder.length;
  
  // Trigger update
  if (input === elements.templateSubject) {
    state.subjectTemplate = input.value;
  } else {
    state.bodyTemplate = input.value;
  }
}

// ----------------------------------------------------
// STEP 3: BROADCAST CONTROL & PREVIEW
// ----------------------------------------------------

function populateEmailColumnSelector() {
  elements.emailColumnSelect.innerHTML = '<option value="" disabled selected>-- Select Header --</option>';
  
  // Attempt to auto-detect email field
  let autoSelectedIndex = -1;
  
  state.csvData.headers.forEach((header, index) => {
    const option = document.createElement('option');
    option.value = header;
    option.textContent = header;
    elements.emailColumnSelect.appendChild(option);
    
    // Auto-detect matches like 'email', 'email address', 'mail', etc.
    const cleanHeader = header.toLowerCase().replace(/[^a-z]/g, '');
    if (cleanHeader === 'email' || cleanHeader === 'emailaddress' || cleanHeader === 'mail') {
      autoSelectedIndex = index + 1; // +1 due to disabled option
    }
  });

  if (autoSelectedIndex !== -1) {
    elements.emailColumnSelect.selectedIndex = autoSelectedIndex;
    state.emailColumn = elements.emailColumnSelect.value;
    addLog(`Auto-detected email column: "${state.emailColumn}"`);
  }
}

// Render dynamic preview
function replacePlaceholders(template, rowRecord) {
  let output = template;
  state.csvData.headers.forEach(header => {
    const placeholder = new RegExp(`\\{\\{\\s*${header.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}\\s*\\}\\}`, 'g');
    const val = rowRecord[header] !== undefined ? rowRecord[header] : '';
    output = output.replace(placeholder, val);
  });
  return output;
}

function updatePreview() {
  const records = state.csvData.records;
  if (records.length === 0) {
    elements.previewIndexLabel.textContent = 'Recipient 0 of 0';
    elements.previewToEmail.textContent = 'No file loaded';
    elements.previewSubject.textContent = 'No Subject Template';
    elements.previewBody.innerHTML = 'Compose body to see preview...';
    return;
  }
  
  // Clamp index
  if (state.previewIndex < 0) state.previewIndex = 0;
  if (state.previewIndex >= records.length) state.previewIndex = records.length - 1;
  
  const record = records[state.previewIndex];
  elements.previewIndexLabel.textContent = `Recipient ${state.previewIndex + 1} of ${records.length}`;
  
  // Display recipient email address
  const emailVal = state.emailColumn ? record[state.emailColumn] : '';
  elements.previewToEmail.textContent = emailVal || '(No Email field selected or empty row)';
  
  // Render Subject
  const renderedSubject = replacePlaceholders(state.subjectTemplate, record);
  elements.previewSubject.textContent = renderedSubject || '(No Subject)';
  
  // Render Body
  const renderedBody = replacePlaceholders(state.bodyTemplate, record);
  if (state.bodyFormat === 'html') {
    elements.previewBody.innerHTML = renderedBody || '<i>(Empty Body)</i>';
  } else {
    elements.previewBody.textContent = renderedBody || '(Empty Body)';
  }
}

// Broadcast Delivery Engine
function setBroadcastStatus(newStatus) {
  state.broadcastStatus = newStatus;
  elements.broadcastStatusBadge.textContent = newStatus.toUpperCase();
  
  // Style badges
  if (newStatus === 'idle') {
    elements.broadcastStatusBadge.className = 'badge';
    elements.btnStartBroadcast.classList.remove('hidden');
    elements.btnPauseBroadcast.classList.add('hidden');
    elements.btnResetBroadcast.disabled = true;
    enableInputsDuringBroadcast(true);
  } else if (newStatus === 'sending') {
    elements.broadcastStatusBadge.className = 'badge badge-warning';
    elements.btnStartBroadcast.classList.add('hidden');
    elements.btnPauseBroadcast.classList.remove('hidden');
    elements.btnResetBroadcast.disabled = false;
    enableInputsDuringBroadcast(false);
  } else if (newStatus === 'paused') {
    elements.broadcastStatusBadge.className = 'badge badge-warning';
    elements.btnStartBroadcast.classList.remove('hidden');
    elements.btnStartBroadcast.textContent = 'Resume Broadcast';
    elements.btnPauseBroadcast.classList.add('hidden');
    elements.btnResetBroadcast.disabled = false;
    enableInputsDuringBroadcast(false);
  } else if (newStatus === 'completed') {
    elements.broadcastStatusBadge.className = 'badge badge-success';
    elements.btnStartBroadcast.classList.remove('hidden');
    elements.btnStartBroadcast.textContent = 'Start Broadcast';
    elements.btnPauseBroadcast.classList.add('hidden');
    elements.btnResetBroadcast.disabled = false;
    enableInputsDuringBroadcast(true);
  }
}

function enableInputsDuringBroadcast(enable) {
  elements.emailColumnSelect.disabled = !enable;
  elements.deliveryDelay.disabled = !enable;
  elements.smtpForm.querySelectorAll('input, button, select').forEach(el => {
    // Keep SMTP form disable state decoupled except for sending
    el.disabled = !enable;
  });
}

function startBroadcast() {
  // Validate configs before starting
  if (!state.smtpConfig) {
    alert('Please configure your SMTP settings in the left sidebar and click "Save Settings".');
    return;
  }
  
  if (state.csvData.records.length === 0) {
    alert('Please upload a file.');
    return;
  }
  
  if (!elements.emailColumnSelect.value) {
    alert('Please select the column that contains recipient emails.');
    elements.emailColumnSelect.focus();
    return;
  }
  
  state.emailColumn = elements.emailColumnSelect.value;
  
  // Set up progress structure if idle or completed
  if (state.broadcastStatus === 'idle' || state.broadcastStatus === 'completed') {
    state.broadcastProgress = {
      success: 0,
      error: 0,
      current: 0,
      total: state.csvData.records.length
    };
    
    // Save composer inputs into state
    state.subjectTemplate = elements.templateSubject.value.trim();
    state.bodyTemplate = elements.templateBody.value;
    
    // Reset indicators
    updateProgressUI();
    addLog(`Starting broadcast sending list of ${state.broadcastProgress.total} emails...`, 'info');
  } else if (state.broadcastStatus === 'paused') {
    addLog('Resuming broadcast...', 'info');
  }
  
  setBroadcastStatus('sending');
  sendNextEmail();
}

function pauseBroadcast() {
  if (state.broadcastStatus !== 'sending') return;
  
  setBroadcastStatus('paused');
  if (state.timerId) {
    clearTimeout(state.timerId);
    state.timerId = null;
  }
  addLog('Broadcast paused by user.', 'info');
}

function resetBroadcast() {
  if (confirm('Are you sure you want to reset broadcast progress?')) {
    if (state.timerId) {
      clearTimeout(state.timerId);
      state.timerId = null;
    }
    state.broadcastProgress = { success: 0, error: 0, current: 0, total: 0 };
    setBroadcastStatus('idle');
    updateProgressUI();
    addLog('Broadcast progress reset.', 'system');
  }
}

function updateProgressUI() {
  const { success, error, current, total } = state.broadcastProgress;
  
  elements.progressRatio.textContent = `${current} / ${total}`;
  elements.statSuccessCount.textContent = success;
  elements.statErrorCount.textContent = error;
  elements.statPendingCount.textContent = total - current;
  
  const percentage = total > 0 ? (current / total) * 100 : 0;
  elements.progressBarFill.style.width = `${percentage}%`;
}

async function sendNextEmail() {
  if (state.broadcastStatus !== 'sending') return;
  
  const { current, total } = state.broadcastProgress;
  if (current >= total) {
    setBroadcastStatus('completed');
    addLog(`Broadcast fully finished! Success: ${state.broadcastProgress.success}, Failed: ${state.broadcastProgress.error}`, 'success');
    alert('Broadcast sending completed!');
    return;
  }

  const record = state.csvData.records[current];
  const toEmail = record[state.emailColumn];
  
  if (!toEmail) {
    state.broadcastProgress.error++;
    state.broadcastProgress.current++;
    updateProgressUI();
    addLog(`[ROW ${current + 1} FAILED] Skipped - empty email value.`, 'error');
    scheduleNext();
    return;
  }

  // Parse subject & body template
  const subject = replacePlaceholders(state.subjectTemplate, record);
  const body = replacePlaceholders(state.bodyTemplate, record);
  const isHtml = state.bodyFormat === 'html';
  const fromEmail = state.smtpConfig.from || state.smtpConfig.user;

  addLog(`Sending to ${toEmail}...`, 'system');

  try {
    const response = await fetch(`${API_BASE}/api/send-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        smtpConfig: state.smtpConfig,
        to: toEmail,
        from: fromEmail,
        subject,
        body,
        isHtml
      })
    });

    const result = await response.json();
    if (response.ok && result.success) {
      state.broadcastProgress.success++;
      addLog(`[SENT SUCCESS] ${toEmail}`, 'success');
    } else {
      state.broadcastProgress.error++;
      addLog(`[SENT FAILED] ${toEmail}: ${result.error}`, 'error');
    }
  } catch (err) {
    state.broadcastProgress.error++;
    addLog(`[SENT ERROR] ${toEmail}: Network error - ${err.message}`, 'error');
  }

  state.broadcastProgress.current++;
  updateProgressUI();
  scheduleNext();
}

function scheduleNext() {
  if (state.broadcastStatus !== 'sending') return;
  
  const delaySec = parseFloat(elements.deliveryDelay.value) || 0;
  addLog(`Waiting ${delaySec}s throttling delay...`, 'system');
  
  state.timerId = setTimeout(() => {
    sendNextEmail();
  }, delaySec * 1000);
}

// ----------------------------------------------------
// EVENT LISTENERS REGISTER
// ----------------------------------------------------

function setupEventListeners() {
  // SMTP Form Submit
  elements.smtpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const success = saveSmtpToStorage();
    if (success) {
      alert('SMTP settings saved!');
    }
  });

  // SMTP Test Button
  elements.btnTestSmtp.addEventListener('click', testSmtpConnection);

  // Toggle Password Visiblity
  elements.togglePasswordBtn.addEventListener('click', () => {
    const isPass = elements.smtpPass.type === 'password';
    elements.smtpPass.type = isPass ? 'text' : 'password';
    elements.togglePasswordBtn.setAttribute('aria-pressed', isPass ? 'true' : 'false');
  });

  // Step Switch Nav buttons
  elements.stepItems.forEach(item => {
    item.addEventListener('click', () => {
      const step = parseInt(item.getAttribute('data-step'));
      navigateToStep(step);
    });
  });

  // Pane Footers Navigation
  elements.btnToStep2.addEventListener('click', () => navigateToStep(2));
  elements.btnBackToStep1.addEventListener('click', () => navigateToStep(1));
  elements.btnToStep3.addEventListener('click', () => navigateToStep(3));
  elements.btnBackToStep2.addEventListener('click', () => navigateToStep(2));

  // CSV Drag and Drop Events
  elements.csvDropzone.addEventListener('click', () => elements.csvFileInput.click());
  elements.csvFileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleCSVFile(e.target.files[0]);
    }
  });

  ['dragenter', 'dragover'].forEach(eventName => {
    elements.csvDropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      elements.csvDropzone.classList.add('dragover');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    elements.csvDropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      elements.csvDropzone.classList.remove('dragover');
    }, false);
  });

  elements.csvDropzone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length > 0) {
      handleCSVFile(files[0]);
    }
  });

  elements.btnRemoveCsv.addEventListener('click', removeCSV);

  // Composer Input Tracking (for cursor insert)
  [elements.templateSubject, elements.templateBody].forEach(input => {
    input.addEventListener('focus', () => {
      state.lastActiveInput = input;
    });
    input.addEventListener('input', () => {
      if (input === elements.templateSubject) {
        state.subjectTemplate = input.value;
      } else {
        state.bodyTemplate = input.value;
      }
    });
  });

  // Body format changer
  elements.bodyFormatRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      state.bodyFormat = e.target.value;
      // Change font style in body template depending on HTML vs Text
      elements.templateBody.style.fontFamily = state.bodyFormat === 'html' ? 'monospace' : 'var(--font-sans)';
    });
  });

  // Broadcast controls
  elements.emailColumnSelect.addEventListener('change', (e) => {
    state.emailColumn = e.target.value;
    updatePreview();
  });

  elements.btnStartBroadcast.addEventListener('click', startBroadcast);
  elements.btnPauseBroadcast.addEventListener('click', pauseBroadcast);
  elements.btnResetBroadcast.addEventListener('click', resetBroadcast);

  // Preview Pagination
  elements.btnPrevPreview.addEventListener('click', () => {
    if (state.previewIndex > 0) {
      state.previewIndex--;
      updatePreview();
    }
  });

  elements.btnNextPreview.addEventListener('click', () => {
    if (state.previewIndex < state.csvData.records.length - 1) {
      state.previewIndex++;
      updatePreview();
    }
  });

  // Clear log
  elements.btnClearLogs.addEventListener('click', () => {
    elements.systemLogs.innerHTML = '';
    addLog('System logs cleared.');
  });
}
