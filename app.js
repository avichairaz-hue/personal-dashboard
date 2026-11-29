// === נתונים התחלתיים ===
const INITIAL_IDEAS = [
  {
    id: 3,
    text: "כלי שמתקן שפה מעורבבת עברית-אנגלית. כותב בשפה אחת, והכלי מחליף מילים לשפה הנכונה לפי הקשר, היכרות איתי, והגיון לשוני/תחבירי",
    status: "new"
  },
  {
    id: 2,
    text: "אפליקציה לילדים (גילאי 11, 9, 4) שמלמדת ידע כללי + ידע ישראלי + מושגי יסוד במתמטיקה וחיים. הומוריסטי, מותאם גיל, ונשלח למכשיר הנייד",
    status: "new"
  },
  {
    id: 1,
    text: "גיגית מחשבות כמו של דמבלדור, אבל עם דגש על ביצוע – לא רק לשמור רעיונות אלא לדחוף אותם לביצוע בפועל",
    status: "progress"
  }
];

const INITIAL_TASKS = [
  {
    id: 100,
    text: "להקים WhatsApp Business ולחבר אותו ל-Zapier",
    done: false
  }
];

const INITIAL_CONTAINERS = [
  {
    id: 2001,
    company: "OOCL",
    number: "CSNU8366233",
    note: "",
    status: "בדוק ידני",
    eta: "",
    etaRaw: "",
    vessel: "",
    origin: "",
    lastCheck: null,
    source: ""
  }
];

const WHATSAPP_API = 'https://terminal49-api-key-request.vercel.app/api/whatsapp';

// טעינה
let tasks = JSON.parse(localStorage.getItem('tasks') || 'null') || INITIAL_TASKS;
let ideas = JSON.parse(localStorage.getItem('ideas') || 'null') || INITIAL_IDEAS;
let containers = JSON.parse(localStorage.getItem('containers') || 'null') || INITIAL_CONTAINERS;
let whatsappMessages = JSON.parse(localStorage.getItem('whatsappMessages') || '[]');
let spamList = JSON.parse(localStorage.getItem('spamList') || '[]');
let importantSenders = JSON.parse(localStorage.getItem('importantSenders') || '[]');
let dismissedKeys = JSON.parse(localStorage.getItem('dismissedKeys') || '[]');
let lastCheckTime = localStorage.getItem('lastWhatsappCheck') || '1970-01-01T00:00:00.000Z';

containers.forEach(c => { if (c.note === undefined) c.note = ''; if (!c.etaRaw) c.etaRaw = ''; });

if (containers.length === 0) {
  containers = INITIAL_CONTAINERS;
  localStorage.setItem('containers', JSON.stringify(containers));
}

if (!localStorage.getItem('ideas')) localStorage.setItem('ideas', JSON.stringify(ideas));
if (!localStorage.getItem('tasks')) localStorage.setItem('tasks', JSON.stringify(tasks));

renderTasks();
renderIdeas();
renderContainers();
renderWhatsapp();

// === משימות ===
function addTask() {
  const input = document.getElementById('taskInput');
  const text = input.value.trim();
  if (!text) return;
  tasks.push({ id: Date.now(), text, done: false });
  saveTasks();
  renderTasks();
  input.value = '';
  input.focus();
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) { task.done = !task.done; saveTasks(); renderTasks(); }
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
}

function renderTasks() {
  const list = document.getElementById('taskList');
  list.innerHTML = tasks.map(task => `
    <li class="${task.done ? 'done' : ''}">
      <div class="idea-header">
        <input type="checkbox" ${task.done ? 'checked' : ''} onchange="toggleTask(${task.id})">
        <span>${escapeHtml(task.text)}</span>
        <button class="delete-btn" onclick="deleteTask(${task.id})">מחק</button>
      </div>
    </li>
  `).join('');
}

function saveTasks() { localStorage.setItem('tasks', JSON.stringify(tasks)); }

// === רעיונות ===
function addIdea() {
  const input = document.getElementById('ideaInput');
  const text = input.value.trim();
  if (!text) return;
  ideas.unshift({ id: Date.now(), text, status: 'new' });
  saveIdeas();
  renderIdeas();
  input.value = '';
  input.focus();
}

function updateIdeaStatus(id, status) {
  const idea = ideas.find(i => i.id === id);
  if (idea) { idea.status = status; saveIdeas(); renderIdeas(); }
}

function deleteIdea(id) {
  ideas = ideas.filter(i => i.id !== id);
  saveIdeas();
  renderIdeas();
}

function getStatusLabel(status) {
  const map = { new: 'חדש', progress: 'בטיפול', execution: 'בביצוע', done: 'הושלם' };
  return map[status] || status;
}

function renderIdeas() {
  const list = document.getElementById('ideaList');
  list.innerHTML = ideas.map(idea => `
    <li>
      <div class="idea-header">
        <span class="status status-${idea.status}">${getStatusLabel(idea.status)}</span>
        <span>${escapeHtml(idea.text)}</span>
      </div>
      <div class="actions">
        <button class="action-btn" onclick="updateIdeaStatus(${idea.id}, 'progress')">בטיפול</button>
        <button class="action-btn" onclick="updateIdeaStatus(${idea.id}, 'execution')">בביצוע</button>
        <button class="action-btn" onclick="updateIdeaStatus(${idea.id}, 'done')">הושלם</button>
        <button class="delete-btn" onclick="deleteIdea(${idea.id})">מחק</button>
      </div>
    </li>
  `).join('');
}

function saveIdeas() { localStorage.setItem('ideas', JSON.stringify(ideas)); }

// === WhatsApp ===
function msgKey(msg) {
  return (msg.from || '') + '|' + (msg.text || '');
}

function isSpam(msg) {
  const text = (msg.text || '').toLowerCase();
  const from = (msg.from || '').toLowerCase();
  return spamList.some(s => 
    text.includes(s.toLowerCase()) || from.includes(s.toLowerCase())
  );
}

function isImportant(msg) {
  const from = (msg.from || '').toLowerCase();
  return importantSenders.some(s => from.includes(s.toLowerCase()));
}

function markSpam(id) {
  const msg = whatsappMessages.find(m => m.id === id);
  if (!msg) return;
  const keyword = prompt('הזן מילת מפתח או שם שולח לסינון עתידי (SPAM):', msg.from || msg.text?.slice(0, 30) || '');
  if (keyword && keyword.trim()) {
    spamList.push(keyword.trim());
    localStorage.setItem('spamList', JSON.stringify(spamList));
    dismissedKeys.push(msgKey(msg));
    localStorage.setItem('dismissedKeys', JSON.stringify(dismissedKeys));
    whatsappMessages = whatsappMessages.filter(m => m.id !== id);
    localStorage.setItem('whatsappMessages', JSON.stringify(whatsappMessages));
    renderWhatsapp();
  }
}

function dismissWhatsapp(id) {
  const msg = whatsappMessages.find(m => m.id === id);
  if (msg) {
    dismissedKeys.push(msgKey(msg));
    localStorage.setItem('dismissedKeys', JSON.stringify(dismissedKeys));
  }
  whatsappMessages = whatsappMessages.filter(m => m.id !== id);
  localStorage.setItem('whatsappMessages', JSON.stringify(whatsappMessages));
  renderWhatsapp();
}

function convertToTask(id) {
  const msg = whatsappMessages.find(m => m.id === id);
  if (!msg) return;
  if (msg.from && !importantSenders.includes(msg.from)) {
    importantSenders.push(msg.from);
    localStorage.setItem('importantSenders', JSON.stringify(importantSenders));
  }
  dismissedKeys.push(msgKey(msg));
  localStorage.setItem('dismissedKeys', JSON.stringify(dismissedKeys));
  const text = `💬 WhatsApp מ-${msg.from || 'לא ידוע'}: ${msg.text || ''}`;
  tasks.unshift({ id: Date.now(), text, done: false });
  saveTasks();
  renderTasks();
  whatsappMessages = whatsappMessages.filter(m => m.id !== id);
  localStorage.setItem('whatsappMessages', JSON.stringify(whatsappMessages));
  renderWhatsapp();
}

function clearSpam() {
  if (confirm('לנקות את רשימת ה-SPAM?')) {
    spamList = [];
    localStorage.setItem('spamList', JSON.stringify(spamList));
    renderWhatsapp();
  }
}

async function fetchWhatsappMessages() {
  const btn = document.getElementById('fetchWhatsappBtn');
  if (btn) btn.textContent = 'בודק...';
  try {
    const res = await fetch(WHATSAPP_API);
    const data = await res.json();
    if (data.messages && Array.isArray(data.messages)) {
      const cutoff = new Date(lastCheckTime).getTime();
      let added = 0;
      data.messages.forEach(m => {
        const key = msgKey(m);
        if (dismissedKeys.includes(key)) return;
        if (whatsappMessages.some(existing => msgKey(existing) === key)) return;
        const msgTime = m.time ? new Date(m.time).getTime() : Date.now();
        if (msgTime <= cutoff) return;
        const msg = { id: Date.now() + Math.random(), from: m.from, text: m.text, time: new Date().toLocaleString('he-IL') };
        if (!isSpam(msg)) {
          whatsappMessages.unshift(msg);
          added++;
        }
      });
      lastCheckTime = new Date().toISOString();
      localStorage.setItem('lastWhatsappCheck', lastCheckTime);
      if (added > 0) {
        localStorage.setItem('whatsappMessages', JSON.stringify(whatsappMessages));
        renderWhatsapp();
      } else {
        renderWhatsapp();
      }
    }
  } catch (e) {
    console.error('WhatsApp fetch failed', e);
    alert('לא הצלחתי למשוך הודעות');
  }
  if (btn) btn.textContent = 'בדוק הודעות חדשות';
}

function renderWhatsapp() {
  const list = document.getElementById('whatsappList');
  const filtered = whatsappMessages.filter(m => !isSpam(m));
  document.getElementById('spamCount').textContent = spamList.length;

  if (filtered.length === 0) {
    list.innerHTML = '<li style="color:#94a3b8; font-size:0.9rem;">אין הודעות חדשות</li>';
    return;
  }

  list.innerHTML = filtered.map(m => {
    const important = isImportant(m);
    return `
    <li style="${important ? 'border-right: 3px solid #22c55e;' : ''}">
      <div class="idea-header">
        <strong>${escapeHtml(m.from || 'לא ידוע')}</strong>
        ${important ? '<span style="color:#22c55e; font-size:0.75rem;">★ חשוב</span>' : ''}
        <span style="font-size:0.75rem; color:#94a3b8;">${m.time || ''}</span>
      </div>
      <div style="margin: 0.3rem 0; font-size:0.95rem;">${escapeHtml(m.text || '')}</div>
      <div class="actions">
        <button class="action-btn" onclick="convertToTask(${m.id})">הפוך למשימה</button>
        <button class="action-btn" style="background:#f59e0b;" onclick="markSpam(${m.id})">סמן כ-SPAM</button>
        <button class="delete-btn" onclick="dismissWhatsapp(${m.id})">התעלם</button>
      </div>
    </li>`;
  }).join('');
}

function addWhatsappMessage(from, text) {
  const msg = {
    id: Date.now(),
    from,
    text,
    time: new Date().toLocaleString('he-IL')
  };
  if (!isSpam(msg) && !dismissedKeys.includes(msgKey(msg))) {
    whatsappMessages.unshift(msg);
    localStorage.setItem('whatsappMessages', JSON.stringify(whatsappMessages));
    renderWhatsapp();
  }
}

// === מכולות ===
function getTrackingUrl(company, number) {
  const n = encodeURIComponent(number);
  const map = {
    'OOCL': `https://www.oocl.com/eng/ourservices/eservices/cargotracking/Pages/cargotracking.aspx?blNumber=${n}`,
    'MAERSK': `https://www.maersk.com/tracking/${n}`,
    'MSC': `https://www.msc.com/track-a-shipment?trackingNumber=${n}`,
    'ZIM': `https://www.zim.com/tools/track-a-shipment?consignment=${n}`,
    'YANG MING': `https://www.yangming.com/e-service/track_trace/track_trace_cargo_tracking.aspx?blno=${n}`,
    'ONE': `https://ecomm.one-line.com/ecom/CUP_HOM_3301.do?ctrCd=${n}`,
    'HAPAG LLOYD': `https://www.hapag-lloyd.com/en/online-business/track/track-by-container-solution.html?container=${n}`,
    'GREEN': `https://www.evergreen-line.com/emodal/cargotracking/cargotracking.jsp?blNumber=${n}`
  };
  return map[company.toUpperCase()] || `https://www.google.com/search?q=${n}+container+tracking`;
}

function openTracking(company, number) {
  const url = getTrackingUrl(company, number);
  window.open(url, '_blank');
}

// פרסור תאריך גמיש: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD
function parseDateString(str) {
  if (!str) return null;
  str = str.trim();
  // DD/MM/YYYY or DD-MM-YYYY
  let m = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) {
    const d = new Date(m[3], m[2] - 1, m[1]);
    if (!isNaN(d.getTime())) return d;
  }
  // YYYY-MM-DD
  m = str.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (m) {
    const d = new Date(m[1], m[2] - 1, m[3]);
    if (!isNaN(d.getTime())) return d;
  }
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
}

function updateEta(id, value) {
  const c = containers.find(x => x.id === id);
  if (c) {
    c.eta = value;
    const d = parseDateString(value);
    c.etaRaw = d ? d.toISOString() : '';
    saveContainers();
    renderContainers();
  }
}

function addContainer() {
  const company = document.getElementById('companyInput').value.trim();
  const number = document.getElementById('containerInput').value.trim();
  const note = document.getElementById('noteInput')?.value.trim() || '';
  if (!company || !number) return alert('הזן חברת ספנות ומספר מכולה');
  containers.unshift({
    id: Date.now(),
    company,
    number,
    note,
    status: 'בדוק ידני',
    eta: '',
    etaRaw: '',
    vessel: '',
    origin: '',
    lastCheck: null,
    source: ''
  });
  saveContainers();
  renderContainers();
  document.getElementById('companyInput').value = '';
  document.getElementById('containerInput').value = '';
  if (document.getElementById('noteInput')) document.getElementById('noteInput').value = '';
}

function deleteContainer(id) {
  containers = containers.filter(c => c.id !== id);
  saveContainers();
  renderContainers();
}

function updateNote(id, value) {
  const c = containers.find(x => x.id === id);
  if (c) {
    c.note = value;
    saveContainers();
  }
}

function parseEta(c) {
  if (c.etaRaw) {
    const d = new Date(c.etaRaw);
    if (!isNaN(d.getTime())) return d.getTime();
  }
  return Infinity;
}

function renderContainers() {
  const container = document.getElementById('containerTable');
  if (!container) return;

  if (containers.length === 0) {
    container.innerHTML = '<p style="color:#94a3b8;">אין מכולות</p>';
    return;
  }

  // מיון: המוקדם ביותר ראשון
  const sorted = [...containers].sort((a, b) => parseEta(a) - parseEta(b));

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>חברה</th>
          <th>מספר מכולה</th>
          <th>הערה</th>
          <th>מועד געה</th>
          <th>מעקב</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        ${sorted.map(c => `
          <tr>
            <td><strong>${escapeHtml(c.company)}</strong></td>
            <td>${escapeHtml(c.number)}</td>
            <td><input class="note-input" value="${escapeHtml(c.note || '')}" placeholder="הערה..." onchange="updateNote(${c.id}, this.value)"></td>
            <td><input class="note-input" value="${escapeHtml(c.eta || '')}" placeholder="15/12/2026" onchange="updateEta(${c.id}, this.value)"></td>
            <td><button class="action-btn" style="background:#3b82f6;" onclick="openTracking('${escapeHtml(c.company)}', '${escapeHtml(c.number)}')">פתח מעקב</button></td>
            <td><button class="delete-btn" onclick="deleteContainer(${c.id})">מחק</button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function saveContainers() { localStorage.setItem('containers', JSON.stringify(containers)); }

// עזר
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Enter keys
document.getElementById('taskInput')?.addEventListener('keypress', e => { if (e.key === 'Enter') addTask(); });
document.getElementById('ideaInput')?.addEventListener('keypress', e => { if (e.key === 'Enter') addIdea(); });
document.getElementById('containerInput')?.addEventListener('keypress', e => { if (e.key === 'Enter') addContainer(); });