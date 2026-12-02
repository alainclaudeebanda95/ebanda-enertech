/*!
 * Ebanda EnerTech Virtual Assistant widget
 * © 2026 Alain Claude Ebanda (Ebanda EnerTech). All rights reserved.
 * Licensed to Ebanda EnerTech clients only. Copying, modification or reuse without written permission is prohibited.
 *
 * Install on a client site:
 *   <script src="https://alainclaudeebanda95.github.io/ebanda-enertech/assistant/widget.js"
 *           data-config="https://alainclaudeebanda95.github.io/ebanda-enertech/assistant/clients/CLIENT.json" defer></script>
 */
(function () {
  'use strict';
  if (window.__ebandaAssistant) return;
  window.__ebandaAssistant = true;

  var script = document.currentScript || document.querySelector('script[data-config]');
  var configUrl = script && script.getAttribute('data-config');
  if (!configUrl) { console.warn('[assistant] missing data-config'); return; }

  var TXT = {
    en: {
      open: 'Chat with us', title: 'Virtual assistant', sub: 'Replies 24/7',
      hello: function (n) { return 'Hi! I am the virtual assistant for ' + n + '. I can answer common questions or take a booking or quote request. How can I help?'; },
      book: 'Book an appointment', quote: 'Request a quote', human: 'Talk to a person', faq: 'Common questions',
      placeholder: 'Type your question…', send: 'Send', close: 'Close',
      notSure: 'I am not sure about that one. I can pass your question to the team: they will get back to you.',
      leave: 'Leave my details',
      askName: 'Sure. What is your name?', askPhone: 'Thanks! What is the best phone number to reach you?',
      askEmail: 'And your email? (type "skip" if you prefer not to)', askService: 'Which service do you need?',
      askWhen: 'When would suit you? (day and time, or "any time")', askNotes: 'Anything else the team should know? (or "no")',
      askQuoteDetails: 'Please describe what you need, so the team can prepare your quote.',
      summary: 'Here is your request:', confirm: 'Send it to the team', edit: 'Start over',
      sent: function (n) { return 'Done! Your request was sent to ' + n + '. This is a request, not a confirmed booking: the team will contact you to confirm.'; },
      sendFail: 'The request could not be sent automatically. Please call us or email us, sorry for the trouble.',
      humanMsg: function (c) { return 'Of course. You can reach the team directly' + (c.phone ? ' at ' + c.phone : '') + (c.email ? ' or ' + c.email : '') + (c.hours ? '. Hours: ' + c.hours : '') + '. Or leave your details and they will call you back.'; },
      phoneBad: 'That does not look like a phone number. Could you check it?',
      privacy: 'Your details are only used to answer your request.',
      typing: 'Typing…', poweredBy: 'Assistant by Ebanda EnerTech', anything: 'Anything else I can help with?'
    },
    fr: {
      open: 'Discuter avec nous', title: 'Assistant virtuel', sub: 'Répond 24 h/24',
      hello: function (n) { return 'Bonjour ! Je suis l’assistant virtuel de ' + n + '. Je peux répondre aux questions fréquentes ou prendre une demande de rendez-vous ou de devis. Comment puis-je vous aider ?'; },
      book: 'Prendre rendez-vous', quote: 'Demander un devis', human: 'Parler à une personne', faq: 'Questions fréquentes',
      placeholder: 'Écrivez votre question…', send: 'Envoyer', close: 'Fermer',
      notSure: 'Je ne suis pas sûr pour cette question. Je peux la transmettre à l’équipe, qui vous répondra.',
      leave: 'Laisser mes coordonnées',
      askName: 'Bien sûr. Quel est votre nom ?', askPhone: 'Merci ! À quel numéro peut-on vous joindre ?',
      askEmail: 'Et votre courriel ? (écrivez « non » si vous préférez)', askService: 'Quel service vous faut-il ?',
      askWhen: 'Quand cela vous conviendrait-il ? (jour et heure, ou « n’importe quand »)', askNotes: 'Autre chose à dire à l’équipe ? (ou « non »)',
      askQuoteDetails: 'Décrivez votre besoin, pour que l’équipe prépare votre devis.',
      summary: 'Voici votre demande :', confirm: 'L’envoyer à l’équipe', edit: 'Recommencer',
      sent: function (n) { return 'C’est fait ! Votre demande a été envoyée à ' + n + '. C’est une demande, pas un rendez-vous confirmé : l’équipe vous contactera pour confirmer.'; },
      sendFail: 'La demande n’a pas pu être envoyée automatiquement. Appelez-nous ou écrivez-nous, désolé pour le dérangement.',
      humanMsg: function (c) { return 'Bien sûr. Vous pouvez joindre l’équipe directement' + (c.phone ? ' au ' + c.phone : '') + (c.email ? ' ou à ' + c.email : '') + (c.hoursFr || c.hours ? '. Heures : ' + (c.hoursFr || c.hours) : '') + '. Ou laissez vos coordonnées et on vous rappelle.'; },
      phoneBad: 'Ce numéro ne semble pas valide. Pouvez-vous vérifier ?',
      privacy: 'Vos coordonnées servent uniquement à répondre à votre demande.',
      typing: 'En train d’écrire…', poweredBy: 'Assistant par Ebanda EnerTech', anything: 'Puis-je vous aider avec autre chose ?'
    }
  };

  var C, L, T, root, log, input, state = { flow: null, step: 0, data: {}, history: [] };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9$ ]+/g, ' '); }
  function pick(o, k) { return (L === 'fr' && o[k + 'Fr']) ? o[k + 'Fr'] : o[k]; }

  fetch(configUrl, { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (cfg) {
    C = cfg;
    var pageLang = (document.documentElement.lang || '').slice(0, 2);
    L = (cfg.languages || ['en']).indexOf(pageLang) >= 0 ? pageLang : (cfg.languages || ['en'])[0];
    T = TXT[L] || TXT.en;
    build();
  }).catch(function (e) { console.warn('[assistant] config error', e); });

  function build() {
    var color = C.color || '#ff4f00';
    var css = '' +
      '.eba-btn{position:fixed;right:20px;bottom:20px;z-index:2147483000;display:flex;align-items:center;gap:8px;background:' + color + ';color:#fff;border:0;border-radius:999px;padding:14px 18px;font:600 15px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 10px 30px -8px rgba(0,0,0,.35);cursor:pointer;min-height:48px}' +
      '.eba-btn svg{width:20px;height:20px}' +
      '.eba-panel{position:fixed;right:20px;bottom:84px;z-index:2147483001;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 110px));background:#fff;color:#1e293b;border-radius:16px;box-shadow:0 24px 60px -12px rgba(0,0,0,.35);display:none;flex-direction:column;overflow:hidden;font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}' +
      '.eba-panel.open{display:flex}' +
      '.eba-head{background:' + (C.headerColor || '#1f3a5f') + ';color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}' +
      '.eba-head b{display:block;font-size:15px}.eba-head small{opacity:.85;font-size:12.5px}' +
      '.eba-dot{width:10px;height:10px;border-radius:50%;background:#4ade80;flex:none}' +
      '.eba-x{margin-left:auto;background:none;border:0;color:#fff;font-size:22px;cursor:pointer;width:40px;height:40px;border-radius:8px}' +
      '.eba-log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:8px;background:#f8fafc}' +
      '.eba-m{max-width:85%;padding:9px 12px;border-radius:14px;white-space:pre-wrap;word-wrap:break-word}' +
      '.eba-bot{background:#fff;border:1px solid #e2e8f0;align-self:flex-start;border-bottom-left-radius:4px}' +
      '.eba-user{background:' + color + ';color:#fff;align-self:flex-end;border-bottom-right-radius:4px}' +
      '.eba-chips{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start}' +
      '.eba-chip{background:#fff;border:1px solid ' + color + ';color:#1e293b;border-radius:999px;padding:8px 12px;font:inherit;font-size:13.5px;cursor:pointer;min-height:36px}' +
      '.eba-chip:hover{background:#fff7ed}' +
      '.eba-foot{display:flex;gap:8px;padding:10px;border-top:1px solid #e2e8f0;background:#fff}' +
      '.eba-in{flex:1;border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;font:16px system-ui,sans-serif;min-height:44px}' +
      '.eba-send{background:' + color + ';color:#fff;border:0;border-radius:10px;padding:0 14px;font-weight:600;cursor:pointer;min-height:44px}' +
      '.eba-note{font-size:11.5px;color:#64748b;text-align:center;padding:6px 10px 8px;background:#fff}' +
      '.eba-sum{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;align-self:stretch;font-size:14px}' +
      '.eba-sum div{display:flex;gap:8px}.eba-sum span{color:#64748b;min-width:84px}' +
      '@media (max-width:480px){.eba-panel{right:12px;left:12px;width:auto;bottom:80px;height:calc(100vh - 100px)}}';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    var btn = document.createElement('button');
    btn.className = 'eba-btn'; btn.type = 'button'; btn.setAttribute('aria-label', T.open);
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg><span>' + esc(T.open) + '</span>';
    root = document.createElement('div');
    root.className = 'eba-panel'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', T.title + ' · ' + C.businessName);
    root.innerHTML =
      '<div class="eba-head"><span class="eba-dot" aria-hidden="true"></span><div><b>' + esc(C.businessName) + '</b><small>' + esc(T.title) + ' · ' + esc(T.sub) + '</small></div>' +
      '<button class="eba-x" type="button" aria-label="' + esc(T.close) + '">×</button></div>' +
      '<div class="eba-log" aria-live="polite"></div>' +
      '<form class="eba-foot"><label style="position:absolute;left:-9999px" for="eba-in">' + esc(T.placeholder) + '</label><input id="eba-in" class="eba-in" autocomplete="off" placeholder="' + esc(T.placeholder) + '"><button class="eba-send" type="submit">' + esc(T.send) + '</button></form>' +
      '<div class="eba-note">' + esc(T.privacy) + ' · ' + esc(T.poweredBy) + '</div>';
    document.body.appendChild(btn); document.body.appendChild(root);
    log = root.querySelector('.eba-log'); input = root.querySelector('.eba-in');
    var started = false;
    btn.addEventListener('click', function () {
      root.classList.toggle('open');
      if (root.classList.contains('open')) { if (!started) { started = true; greet(); } input.focus(); }
    });
    root.querySelector('.eba-x').addEventListener('click', function () { root.classList.remove('open'); btn.focus(); });
    window.ebandaAssistant = {
      open: function () { if (!root.classList.contains('open')) btn.click(); },
      ask: function (q) { window.ebandaAssistant.open(); setTimeout(function () { user(q); handle(q); }, 150); }
    };
    if (script && script.getAttribute('data-open') === 'true' && window.innerWidth > 900) btn.click();
    root.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault(); var v = input.value.trim(); if (!v) return; input.value = ''; user(v); handle(v);
    });
  }

  function add(cls, html) { var d = document.createElement('div'); d.className = cls; d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }
  function bot(t) { state.history.push({ role: 'assistant', content: t }); return add('eba-m eba-bot', esc(t)); }
  function user(t) { state.history.push({ role: 'user', content: t }); add('eba-m eba-user', esc(t)); }
  function chips(list) {
    var d = add('eba-chips', '');
    list.forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'eba-chip'; b.textContent = c.label;
      b.addEventListener('click', function () { d.remove(); user(c.label); c.go(); }); d.appendChild(b);
    });
  }
  function menu() {
    var m = [];
    if (C.booking !== false) m.push({ label: T.book, go: function () { startFlow('booking'); } });
    if (C.quotes !== false) m.push({ label: T.quote, go: function () { startFlow('quote'); } });
    m.push({ label: T.faq, go: showFaq });
    m.push({ label: T.human, go: function () { bot(T.humanMsg(C)); chips([{ label: T.leave, go: function () { startFlow('callback'); } }]); } });
    chips(m);
  }
  function greet() { bot(T.hello(C.businessName)); menu(); }
  function showFaq() {
    var q = (C.faq || []).slice(0, 6).map(function (f) { return { label: pick(f, 'q'), go: function () { bot(pick(f, 'a')); after(); } }; });
    if (!q.length) { bot(T.notSure); return; }
    chips(q);
  }
  function after() { setTimeout(function () { bot(T.anything); menu(); }, 350); }

  function bestFaq(text) {
    var STOP = ' the you your are and for can how what when where who why does have has with this that our are any about from will would could should please want need est les des une vous pour avec que qui quoi quand comment estce votre vos nous sont pas mon mes faire fait ';
    var words = norm(text).split(' ').filter(function (w) { return w.length > 2 && STOP.indexOf(' ' + w + ' ') < 0; });
    var best = null, score = 0;
    (C.faq || []).forEach(function (f) {
      var keys = (f.keywords || []).concat(norm(f.q + ' ' + (f.qFr || '')).split(' ')).map(norm).filter(function (k) { return STOP.indexOf(' ' + k.trim() + ' ') < 0; });
      var s = 0;
      words.forEach(function (w) { keys.forEach(function (k) { k = k.trim(); if (!k) return; if (k === w) s += 2; else if (k.length > 3 && (k.indexOf(w) === 0 || w.indexOf(k) === 0)) s += 1; }); });
      (f.keywords || []).forEach(function (k) { if (norm(text).indexOf(norm(k)) >= 0 && k.indexOf(' ') > 0) s += 3; });
      if (s > score) { score = s; best = f; }
    });
    return score >= 2 ? { f: best, score: score } : null;
  }
  var INTENT = {
    booking: ['book', 'booking', 'appointment', 'schedule', 'reserve', 'rendez', 'rdv', 'reserver', 'reservation'],
    quote: ['quote', 'estimate', 'price for', 'how much', 'devis', 'estimation', 'soumission'],
    human: ['human', 'person', 'someone', 'call me', 'agent', 'humain', 'personne', 'rappeler', 'parler']
  };
  function intent(text) {
    var n = norm(text);
    for (var k in INTENT) { if (INTENT[k].some(function (w) { return n.indexOf(w) >= 0; })) return k; }
    return null;
  }

  function handle(text) {
    if (state.flow) return flowStep(text);
    var it = intent(text), m = bestFaq(text), f = m && m.f;
    var nt = norm(text), askingWalkIn = /without|sans|walk/.test(nt);
    if (it === 'booking' && C.booking !== false && !askingWalkIn) return startFlow('booking');
    if (m && m.score >= 4) { bot(pick(f, 'a')); return after(); }
    if (it === 'human') { bot(T.humanMsg(C)); return chips([{ label: T.leave, go: function () { startFlow('callback'); } }]); }
    if (f) { bot(pick(f, 'a')); return after(); }
    if (it === 'quote' && C.quotes !== false) return startFlow('quote');
    if (C.aiEndpoint) return askAI(text);
    bot(T.notSure); chips([{ label: T.leave, go: function () { startFlow('callback'); } }, { label: T.human, go: function () { bot(T.humanMsg(C)); } }]);
  }

  function askAI(text) {
    var t = add('eba-m eba-bot', esc(T.typing));
    fetch(C.aiEndpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client: C.clientId, lang: L, messages: state.history.slice(-10) })
    }).then(function (r) { return r.json(); }).then(function (d) {
      t.remove();
      var reply = (d && d.reply) || T.notSure; bot(reply);
      if (d && d.action === 'booking') return startFlow('booking');
      if (d && d.action === 'quote') return startFlow('quote');
      if (d && d.action === 'callback') return chips([{ label: T.leave, go: function () { startFlow('callback'); } }]);
      after();
    }).catch(function () { t.remove(); bot(T.notSure); chips([{ label: T.leave, go: function () { startFlow('callback'); } }]); });
  }

  var FLOWS = {
    booking: ['name', 'phone', 'email', 'service', 'when', 'notes'],
    quote: ['name', 'phone', 'email', 'service', 'details', 'notes'],
    callback: ['name', 'phone', 'notes']
  };
  var ASK = { name: 'askName', phone: 'askPhone', email: 'askEmail', service: 'askService', when: 'askWhen', notes: 'askNotes', details: 'askQuoteDetails' };

  function startFlow(f) { state.flow = f; state.step = 0; state.data = { type: f }; askStep(); }
  function askStep() {
    var field = FLOWS[state.flow][state.step];
    bot(T[ASK[field]]);
    if (field === 'service' && (C.services || []).length) {
      chips(C.services.map(function (s) { var lbl = pick(s, 'name'); return { label: lbl, go: function () { flowStep(lbl, true); } }; }));
    }
  }
  function skip(v) { return /^(skip|no|non|none|aucun|rien|n\/a|-)$/i.test(v.trim()); }
  function flowStep(v, fromChip) {
    var field = FLOWS[state.flow][state.step];
    if (!field) { state.flow = null; return handle(v); }
    if (field === 'phone') {
      var digits = v.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 11) { bot(T.phoneBad); return; }
    }
    state.data[field] = (field === 'email' || field === 'notes') && skip(v) ? '' : v;
    state.step++;
    if (state.step < FLOWS[state.flow].length) return askStep();
    summary();
  }
  function summary() {
    var d = state.data, lab = L === 'fr'
      ? { name: 'Nom', phone: 'Téléphone', email: 'Courriel', service: 'Service', when: 'Moment', details: 'Besoin', notes: 'Notes' }
      : { name: 'Name', phone: 'Phone', email: 'Email', service: 'Service', when: 'When', details: 'Details', notes: 'Notes' };
    bot(T.summary);
    var rows = FLOWS[state.flow].filter(function (k) { return d[k]; }).map(function (k) { return '<div><span>' + esc(lab[k]) + '</span><b>' + esc(d[k]) + '</b></div>'; }).join('');
    add('eba-sum', rows);
    chips([{ label: T.confirm, go: submit }, { label: T.edit, go: function () { startFlow(state.flow); } }]);
  }
  function submit() {
    var d = state.data; var payload = {
      client: C.clientId, business: C.businessName, type: d.type, name: d.name || '', phone: d.phone || '', email: d.email || '',
      service: d.service || '', when: d.when || '', details: d.details || '', notes: d.notes || '', lang: L,
      page: location.href, sentAt: new Date().toISOString(),
      transcript: state.history.map(function (m) { return (m.role === 'user' ? 'Customer: ' : 'Assistant: ') + m.content; }).join('\n').slice(-4000)
    };
    var flow = state.flow; state.flow = null;
    if (!C.leadEndpoint) { mailFallback(payload); return; }
    fetch(C.leadEndpoint, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })
      .then(function () { bot(T.sent(C.businessName)); after(); })
      .catch(function () { mailFallback(payload); });
    void flow;
  }
  function mailFallback(p) {
    bot(T.sendFail);
    if (C.email) {
      var body = Object.keys(p).filter(function (k) { return k !== 'transcript' && p[k]; }).map(function (k) { return k + ': ' + p[k]; }).join('\n');
      var a = add('eba-chips', ''); var link = document.createElement('a');
      link.className = 'eba-chip'; link.style.textDecoration = 'none';
      link.href = 'mailto:' + C.email + '?subject=' + encodeURIComponent('Request from website · ' + (p.name || '')) + '&body=' + encodeURIComponent(body);
      link.textContent = C.email; a.appendChild(link);
    }
    after();
  }
})();
