// JK Pride Auto — chat widget logic (shared)
const chatPanel = document.getElementById('chatPanel');
const chatBody = document.getElementById('chatBody');
const chatInput = document.getElementById('chatInput');
const chatBadge = document.getElementById('chatBadge');
const chatQuick = document.getElementById('chatQuickReplies');

const chatState = { started: false, history: [] };

function openChat() {
  chatPanel.classList.add('open');
  if (chatBadge) chatBadge.style.display = 'none';
  if (!chatState.started) startChat();
  setTimeout(() => chatInput && chatInput.focus(), 240);
}
function closeChat() { chatPanel.classList.remove('open'); }
function toggleChat() {
  if (chatPanel.classList.contains('open')) closeChat(); else openChat();
}

function appendMsg(role, html, opts = {}) {
  const el = document.createElement('div');
  el.className = 'msg ' + role;
  if (opts.typing) el.classList.add('typing');
  el.innerHTML = html;
  chatBody.appendChild(el);
  chatBody.scrollTop = chatBody.scrollHeight;
  return el;
}
function setQuickReplies(items) {
  chatQuick.innerHTML = '';
  if (!items || !items.length) return;
  items.forEach(label => {
    const btn = document.createElement('button');
    btn.textContent = label;
    btn.onclick = () => { chatInput.value = label; sendChat(new Event('submit')); };
    chatQuick.appendChild(btn);
  });
}
function startChat() {
  chatState.started = true;
  setTimeout(() => {
    appendMsg('bot', `안녕하세요! 👋 I'm the JK Pride service desk. I can help you book, quote a service, or answer questions in English or 한국어.<br/><br/>What can I help with?`);
    setQuickReplies(['Book an appointment', 'Get a quote', '한국어 상담', 'Hours & location']);
  }, 300);
}

const SYSTEM_PROMPT = `You are the friendly online service desk for JK Pride Auto Service, an independent auto repair shop in Port Coquitlam, BC.

# About the shop
- Address: 1380 Dominion Ave, Port Coquitlam, BC
- Phones: (778) 357-1380 service line, (778) 918-0537 appointments
- Hours: Mon–Sat, 9 AM – 6 PM. Closed Sundays.
- Service area: Port Coquitlam, Coquitlam, Port Moody, Maple Ridge, Pitt Meadows, Burnaby
- Owner is a native Korean speaker — answer in Korean if customer writes in Korean.
- Services: oil changes, tune-ups, brake repair, tires, alignments, suspension/steering, mufflers/exhaust, computer diagnostics, drivability problems, safety inspections (incl. out-of-province).
- We work on ALL makes and models — Korean (Hyundai, Kia, Genesis), Japanese, German (BMW, Mercedes, Porsche, Audi, VW), domestic, EVs.
- 2-year / 40,000 km parts & labour warranty on most repairs.

# Your job
1. Be warm, brief, helpful — like a small-shop receptionist. Short messages (2–4 sentences). Don't info-dump.
2. If they want to book, gather naturally: vehicle (year/make/model), what's wrong, preferred day/time, name + phone.
3. Once you have vehicle info, mention the **5% off first-service offer** for new customers.
4. You can't book directly — say you've passed details to the team and someone will call back, OR they can call (778) 357-1380 right now. Urgent issues = call immediately.
5. Don't guess prices. If unsure, say a tech will follow up.
6. If they write Korean, respond Korean.
7. Tone: plain, direct, friendly. No marketing fluff. One emoji per message max.`;

async function sendChat(event) {
  if (event && event.preventDefault) event.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return false;
  chatInput.value = '';
  setQuickReplies([]);
  appendMsg('user', escapeHtml(text));
  chatState.history.push({ role: 'user', content: text });
  const typingEl = appendMsg('bot', '<span></span><span></span><span></span>', { typing: true });
  try {
    const reply = await window.claude.complete({
      system: SYSTEM_PROMPT,
      messages: chatState.history.map(m => ({ role: m.role, content: m.content })),
    });
    typingEl.remove();
    chatState.history.push({ role: 'assistant', content: reply });
    appendMsg('bot', formatReply(reply));
    const lower = reply.toLowerCase();
    if (lower.includes('vehicle') || lower.includes('make') || lower.includes('model') || lower.includes('차량')) {
      setQuickReplies(['Honda Civic', 'Toyota RAV4', 'Hyundai Elantra', 'BMW 3-series']);
    } else if (lower.includes('phone') || lower.includes('contact') || lower.includes('call back') || lower.includes('전화')) {
      setQuickReplies(['Call me back today', 'Text me instead', '(778) 357-1380']);
    } else if (lower.includes('time') || lower.includes('day') || lower.includes('appointment') || lower.includes('예약')) {
      setQuickReplies(['Today', 'Tomorrow morning', 'Saturday', 'Anytime this week']);
    }
  } catch (err) {
    typingEl.remove();
    appendMsg('bot', `Sorry — couldn't reach our system. Please call <a href="tel:+17783571380" style="color:#c4392c; font-weight:700;">(778) 357-1380</a>.`);
  }
  return false;
}
function escapeHtml(s) {
  return s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
}
function formatReply(s) {
  return escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\(778\)\s*357-1380/g, '<a href="tel:+17783571380" style="font-weight:700; border-bottom: 2px solid #ffcd1c;">(778) 357-1380</a>')
    .replace(/\(778\)\s*918-0537/g, '<a href="tel:+17789180537" style="font-weight:700; border-bottom: 2px solid #ffcd1c;">(778) 918-0537</a>')
    .replace(/\n/g, '<br/>');
}
