/* Portfolio homepage behaviour — ported from design-handoff/Main.dc.html (DCLogic.renderVals).
   Live chat is handled separately by js/chat.js. */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var canHover = window.matchMedia('(hover: hover)');
  var emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((v || '').trim()); };
  var firstName = function (v) { return (v || '').trim().split(/\s+/)[0] || 'there'; };

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }

  function postJSON(url, body) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  function store(kind, key, val) {
    try {
      var s = window[kind];
      if (val === undefined) return s.getItem(key);
      s.setItem(key, val);
    } catch (e) { return null; }
  }

  /* ═══ THEME ═══ */
  var themeBtn = $('theme-toggle');
  function syncThemeLabel() {
    var label = root.classList.contains('theme-light') ? 'Switch to dark mode' : 'Switch to light mode';
    themeBtn.setAttribute('aria-label', label);
    themeBtn.setAttribute('title', label);
  }
  themeBtn.addEventListener('click', function () {
    var next = root.classList.contains('theme-light') ? 'dark' : 'light';
    root.classList.remove('theme-dark', 'theme-light');
    root.classList.add('theme-' + next);
    store('localStorage', 'ak-theme', next);
    syncThemeLabel();
  });
  syncThemeLabel();

  /* ═══ MOBILE NAV ═══ */
  var navBtn = $('nav-toggle');
  var menu = $('mobile-menu');
  function setNav(open) {
    menu.hidden = !open;
    navBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    navBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    navBtn.querySelector('.ic-burger').toggleAttribute('hidden', open);
    navBtn.querySelector('.ic-close').toggleAttribute('hidden', !open);
  }
  navBtn.addEventListener('click', function () { setNav(menu.hidden); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !menu.hidden) { setNav(false); navBtn.focus(); }
  });
  window.matchMedia('(min-width: 1081px)').addEventListener('change', function (m) { if (m.matches) setNav(false); });

  /* ═══ HERO TILT ═══ */
  var hero = $('top');
  var tiltAll = hero.querySelectorAll('[data-tilt="1"]');
  var tiltAv = hero.querySelector('[data-tilt="av"]');
  var tiltFrame = 0;
  function applyTilt(rx, ry) {
    var t = 'perspective(1400px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)';
    for (var i = 0; i < tiltAll.length; i++) tiltAll[i].style.transform = t;
    tiltAv.style.transform = 'perspective(1400px) rotateX(' + (rx * 0.45).toFixed(2) + 'deg) rotateY(' + (ry * 0.55).toFixed(2) + 'deg)';
  }
  hero.addEventListener('mousemove', function (e) {
    if (!canHover.matches || reduceMotion.matches) return;
    var r = hero.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width - 0.5;
    var y = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(tiltFrame);
    tiltFrame = requestAnimationFrame(function () { applyTilt(+(-y * 16).toFixed(2), +(x * 22).toFixed(2)); });
  });
  hero.addEventListener('mouseleave', function () { cancelAnimationFrame(tiltFrame); applyTilt(0, 0); });

  /* ═══ EXPERTISE — filterable skills ═══ */
  var GROUPS = {
    core: ['Threat Hunting', 'Incident Response', 'Digital Forensics', 'OSINT', 'Log Analysis', 'Packet Inspection', 'Network Security', 'Cloud Security Monitoring', 'Vulnerability Assessment', 'Email Header Analysis', 'Email Security & Mbox', 'Fraud Investigation', 'CAN Log Analysis', 'EV Telemetry Analysis'],
    siem: ['CrowdStrike Falcon', 'SecureWorks Taegis XDR', 'Trellix Helix', 'Sumo Logic', 'ELK Stack', 'QRadar', 'OSSIM'],
    edr: ['SentinelOne', 'Cortex XDR', 'Trellix EDR', 'Trellix ePO', 'Trellix IPS', 'Trellix DLP', 'FireEye DoD'],
    cloud: ['AWS', 'Azure', 'GCP', 'AWS GuardDuty', 'Azure Defender', 'Azure Security Center', 'GCP Admin Center', 'Wiz', 'Palo Alto SaaS Security'],
    soar: ['incident.io', 'Swimlane', 'DFIR-IRIS'],
    tools: ['Wireshark', 'Nmap', 'Tenable / Nessus', 'Qualys', 'Flare', 'SpyCloud', 'CloudSEK XVigil', 'BitSight', 'HackerOne', 'Trufflehog', 'KnowBe4', 'Datadog', 'Forcepoint DLP', 'Trellix Web Gateway', 'DNS Recon', 'Malware Analysis'],
    devops: ['Docker', 'GitLab', 'Artifactory', 'ServiceNow', 'Jira', 'Confluence', 'Kibana', 'Axonius', 'New Relic'],
    code: ['Python', 'C#', 'C++', 'Java', 'Linux', 'Windows', 'macOS'],
    ai: ['Claude', 'ChatGPT', 'Gemini', 'DeepSeek', 'Meta Llama 3', 'Dolphin LLM', 'Prompt Engineering']
  };
  var SKILL_LABELS = [['all', 'All'], ['core', 'Core ops'], ['siem', 'SIEM / XDR'], ['edr', 'EDR'], ['cloud', 'Cloud'], ['soar', 'SOAR'], ['tools', 'Tools'], ['devops', 'DevOps'], ['code', 'Code & OS'], ['ai', 'AI / LLM']];
  var ALL_SKILLS = Object.keys(GROUPS).reduce(function (a, k) { return a.concat(GROUPS[k]); }, []);

  function renderTabs(container, items, current, onPick) {
    container.textContent = '';
    items.forEach(function (it) {
      var on = it.id === current;
      var b = el('button', { type: 'button', class: on ? 'tab tab-on' : 'tab', 'aria-pressed': on ? 'true' : 'false' }, it.label);
      b.addEventListener('click', function () { onPick(it.id); });
      container.appendChild(b);
    });
  }

  function renderSkills(cat) {
    renderTabs($('skill-tabs'), SKILL_LABELS.map(function (l) { return { id: l[0], label: l[1] }; }), cat, function (id) {
      renderSkills(id);
      var btn = $('skill-tabs').querySelector('[aria-pressed="true"]');
      if (btn) btn.focus();
    });
    var chips = $('skill-chips');
    chips.textContent = '';
    (cat === 'all' ? ALL_SKILLS : GROUPS[cat]).forEach(function (s) { chips.appendChild(el('span', { class: 'chip' }, s)); });
  }
  $('skill-count').textContent = ALL_SKILLS.length;
  renderSkills('all');

  /* ═══ LABS — simulations + 3D kill-chain stack ═══ */
  // Stage data mirrors js/sim-data-*.js. URLs are same-origin.
  var SIMS = {
    aitm: {
      code: 'SIM-01', title: 'AiTM phishing & BEC', meta: 'Evilginx2 · MFA bypass · session hijack',
      caseId: 'IR-2024-0612', actor: 'APT-FIN11', tool: 'Evilginx2',
      desc: 'An Adversary-in-the-Middle phishing campaign against Microsoft 365 — MFA bypass, session hijacking and business email compromise, then containment.',
      url: '/attack-sim.html',
      stages: [['Infrastructure Setup', 'Resource Development'], ['Phishing Delivery', 'Initial Access'], ['AiTM Proxy Intercept', 'Credential Access'], ['Session Hijack', 'Credential Access'], ['OAuth Persistence', 'Persistence'], ['Business Email Compromise', 'Collection'], ['Data Exfiltration', 'Exfiltration'], ['Containment', 'Incident Response']]
    },
    malware: {
      code: 'SIM-02', title: 'Malware lifecycle', meta: 'AsyncRAT · TA505 · finance endpoint',
      caseId: 'IR-2024-0847', actor: 'TA505', tool: 'AsyncRAT',
      desc: 'A spearphishing attachment drops AsyncRAT on a finance workstation — from first execution to network-wide compromise and containment.',
      url: '/malware-simulation.html',
      stages: [['Initial Delivery', 'Initial Access'], ['Execution', 'Execution'], ['Defense Evasion', 'Defense Evasion'], ['Persistence', 'Persistence'], ['Command & Control', 'Command and Control'], ['Discovery', 'Discovery'], ['Credential Access', 'Credential Access'], ['Lateral Movement', 'Lateral Movement'], ['Exfiltration', 'Exfiltration'], ['Containment', 'Incident Response']]
    },
    ransomware: {
      code: 'SIM-03', title: 'Ransomware — LockBit 3.0', meta: 'Exposed RDP · double extortion · 23 hosts',
      caseId: 'IR-2025-1203', actor: 'LockBit affiliate', tool: 'LockBit 3.0',
      desc: 'A LockBit affiliate playbook — brute-forced RDP to data theft, shadow-copy deletion, encryption and a ransom note, then IR containment.',
      url: '/ransomware-simulation.html',
      stages: [['Initial Access', 'Initial Access'], ['Execution', 'Execution'], ['Defense Evasion', 'Defense Evasion'], ['Persistence', 'Persistence'], ['Credential Access', 'Credential Access'], ['Internal Recon', 'Discovery'], ['Lateral Movement', 'Lateral Movement'], ['Data Exfiltration', 'Exfiltration'], ['Inhibit Recovery', 'Impact'], ['Encryption', 'Impact'], ['Ransom Demand', 'Impact'], ['Containment / IR', 'Incident Response']]
    }
  };
  var HUB_URL = 'https://arunjitkcom.notion.site/Cyber-Security-Hub-c9062a39de4d4029b4637b81fcf939e6?source=copy_link';
  var STAGE_COLORS = ['155,140,255', '127,168,255', '79,209,255', '255,200,87', '255,138,91', '255,107,107'];
  var simId = 'aitm';
  var hl = 0;

  function stageRgb(i, n) {
    return i === n - 1 ? '59,232,160' : STAGE_COLORS[Math.min(5, Math.floor((i / Math.max(1, n - 2)) * 5))];
  }

  function renderSimList() {
    var list = $('sim-list');
    list.textContent = '';
    Object.keys(SIMS).forEach(function (id) {
      var m = SIMS[id];
      var on = id === simId;
      var b = el('button', { type: 'button', class: on ? 'simcard simcard-on' : 'simcard', 'aria-pressed': on ? 'true' : 'false' });
      b.appendChild(el('span', { class: 'mono', style: 'font-size: 12px; color: var(--acc2t)' }, m.code));
      var mid = el('span', { style: 'display: flex; flex-direction: column; gap: 2px; min-width: 0' });
      mid.appendChild(el('span', { style: 'font-weight: 600; font-size: 16px; color: var(--text)' }, m.title));
      mid.appendChild(el('span', { style: 'font-size: 13px; color: var(--dim)' }, m.meta));
      b.appendChild(mid);
      b.appendChild(el('span', { class: 'mono', style: 'font-size: 12px; color: var(--dim); white-space: nowrap' }, m.stages.length + ' stages'));
      b.addEventListener('click', function () { pickSim(id); });
      list.appendChild(b);
    });
  }

  function buildPlates() {
    var wrap = $('sim-plates');
    wrap.textContent = '';
    SIMS[simId].stages.forEach(function (st, i) {
      var outer = el('div', { style: 'position: absolute; inset: 0; transform-style: preserve-3d; transition: transform .5s cubic-bezier(.2,.7,.2,1)' });
      var plate = el('div', { class: 'plate a-lift' });
      plate.style.cssText = 'animation-delay: ' + (-i * 0.35).toFixed(2) + 's; padding: 14px 16px; font-size: 12px; transition: background .4s, border-color .4s, color .4s, box-shadow .4s';
      plate.textContent = String(i + 1).padStart(2, '0') + ' · ' + st[0];
      outer.appendChild(plate);
      wrap.appendChild(outer);
    });
  }

  function paintPlates() {
    var sim = SIMS[simId];
    var n = sim.stages.length;
    var spacing = 300 / (n - 1);
    var outers = $('sim-plates').children;
    for (var i = 0; i < outers.length; i++) {
      var rgb = stageRgb(i, n);
      var on = i === hl;
      var plate = outers[i].firstChild;
      outers[i].style.transform = 'translateZ(' + Math.round(i * spacing + (on ? 34 : 0)) + 'px)';
      plate.style.background = 'rgba(' + rgb + ',' + (on ? '.24' : '.06') + ')';
      plate.style.border = '1px solid rgba(' + rgb + ',' + (on ? '1' : '.42') + ')';
      plate.style.color = on ? 'var(--text)' : 'rgba(' + rgb + ',.75)';
      plate.style.boxShadow = on ? '0 0 60px rgba(' + rgb + ',.45)' : 'none';
    }
    $('hl-num').textContent = String(hl + 1).padStart(2, '0');
    $('hl-total').textContent = String(n).padStart(2, '0');
    $('hl-label').textContent = sim.stages[hl][0];
    $('hl-tactic').textContent = sim.stages[hl][1];
    $('hl-tactic').style.borderColor = 'rgba(' + stageRgb(hl, n) + ',.6)';
  }

  function renderSimDetails() {
    var sim = SIMS[simId];
    $('sim-case').textContent = sim.caseId;
    $('sim-actor').textContent = sim.actor;
    $('sim-tool').textContent = sim.tool;
    $('sim-desc').textContent = sim.desc;
    $('sim-code').textContent = sim.code;
  }

  function pickSim(id) {
    simId = id;
    hl = 0;
    renderSimList();
    renderSimDetails();
    buildPlates();
    paintPlates();
    var btn = $('sim-list').querySelector('[aria-pressed="true"]');
    if (btn) btn.focus();
  }

  renderSimList();
  renderSimDetails();
  buildPlates();
  paintPlates();

  // Auto-step the highlighted stage; paused when the tab is hidden or motion is reduced.
  var stepTimer = null;
  function syncStepper() {
    var run = !document.hidden && !reduceMotion.matches;
    if (run && !stepTimer) {
      stepTimer = setInterval(function () {
        hl = (hl + 1) % SIMS[simId].stages.length;
        paintPlates();
      }, 1800);
    } else if (!run && stepTimer) {
      clearInterval(stepTimer);
      stepTimer = null;
    }
  }
  document.addEventListener('visibilitychange', syncStepper);
  reduceMotion.addEventListener('change', syncStepper);
  syncStepper();

  /* ═══ DIALOGS — fixed, centred, focus-trapped ═══ */
  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
  var activeDlg = null;

  function focusables(dlg) {
    return Array.prototype.filter.call(dlg.querySelectorAll(FOCUSABLE), function (n) {
      return n.offsetParent !== null || n.getClientRects().length > 0;
    });
  }

  function openDialog(dlg, trigger, focusEl) {
    if (activeDlg && activeDlg.el !== dlg) closeDialog();
    activeDlg = { el: dlg, trigger: trigger || document.activeElement };
    dlg.hidden = false;
    root.classList.add('modal-lock');
    var target = focusEl || focusables(dlg)[0];
    if (target) target.focus();
  }

  function closeDialog() {
    if (!activeDlg) return;
    var d = activeDlg;
    activeDlg = null;
    d.el.hidden = true;
    root.classList.remove('modal-lock');
    if (d.el.onclose) d.el.onclose();
    if (d.trigger && document.contains(d.trigger)) d.trigger.focus();
  }

  [$('resume-dlg'), $('acc-dlg'), $('lightbox')].forEach(function (dlg) {
    dlg.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeDialog(); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation(); // keep js/chat.js's document-level Esc from also closing the chat
        closeDialog();
        return;
      }
      if (e.key !== 'Tab') return;
      var f = focusables(dlg);
      if (!f.length) return;
      var first = f[0];
      var last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  });

  function showErr(node, msg) {
    node.textContent = msg || '';
    node.hidden = !msg;
  }

  /* ─── Résumé: /api/download-lead (fire-and-forget, never blocks the download) ─── */
  var rmDlg = $('resume-dlg');
  var rmForm = $('rm-form');
  var rmErr = $('rm-err');
  var leadDone = false;

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open="resume"]');
    if (!t) return;
    showErr(rmErr, '');
    rmForm.hidden = leadDone;
    $('rm-done').hidden = !leadDone;
    openDialog(rmDlg, t, leadDone ? $('rm-download') : $('rm-name'));
  });
  rmForm.addEventListener('input', function () { showErr(rmErr, ''); });
  rmForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('rm-name').value.trim();
    var email = $('rm-email').value.trim();
    var phone = $('rm-phone').value.trim();
    if (!name) { showErr(rmErr, 'Please add your name.'); $('rm-name').focus(); return; }
    if (!emailOk(email)) { showErr(rmErr, 'Please enter a valid email address.'); $('rm-email').focus(); return; }
    postJSON('/api/download-lead', { name: name, email: email, phone: phone }).catch(function () {});
    leadDone = true;
    $('rm-first').textContent = firstName(name);
    rmForm.hidden = true;
    $('rm-done').hidden = false;
    $('rm-download').focus();
  });

  /* ─── Labs / hub access: /api/sim-access, /api/hub-access ─── */
  var accDlg = $('acc-dlg');
  var accForm = $('acc-form');
  var accErr = $('acc-err');
  var accBtn = $('acc-btn');
  var accKind = 'sim';
  var accSim = null;
  var ACCESS_KEY = 'ak-access';

  function savedAccess() {
    try { return JSON.parse(store('sessionStorage', ACCESS_KEY) || 'null'); } catch (e) { return null; }
  }

  function showGranted(who) {
    accForm.hidden = true;
    $('acc-granted').hidden = false;
    $('acc-greet').textContent = who ? ', ' + who : '';
  }

  function openAccess(kind, trigger) {
    accKind = kind;
    accSim = SIMS[simId];
    var hub = kind === 'hub';
    $('acc-kicker').textContent = hub ? 'Knowledge base' : accSim.code + ' · ' + accSim.stages.length + ' stages';
    $('acc-title').textContent = hub ? 'Cyber Security Hub' : accSim.title;
    $('acc-intro').textContent = hub ? 'Enter your name and email to open my security notes and research on Notion.' : 'Enter your name and email to open the incident replay console.';
    $('acc-note').textContent = hub ? 'The hub opens on Notion in a new tab.' : 'The simulation opens in a new tab. Use the arrow keys or Autoplay to step through each stage.';
    $('acc-cta').href = hub ? HUB_URL : accSim.url;
    $('acc-cta-label').textContent = hub ? 'Open the hub' : 'Open ' + accSim.code;
    accBtn.textContent = hub ? 'Get access' : 'Get access & launch';
    accBtn.disabled = false;
    showErr(accErr, '');

    var saved = savedAccess();
    if (saved) {
      // Already verified this visit: skip the form, but still log which resource was opened.
      postJSON(hub ? '/api/hub-access' : '/api/sim-access', { name: saved.name, email: saved.email }).catch(function () {});
      showGranted(firstName(saved.name));
      openDialog(accDlg, trigger, $('acc-cta'));
    } else {
      accForm.hidden = false;
      $('acc-granted').hidden = true;
      openDialog(accDlg, trigger, $('acc-name'));
    }
  }

  $('sim-launch').addEventListener('click', function (e) { openAccess('sim', e.currentTarget); });
  $('hub-open').addEventListener('click', function (e) { openAccess('hub', e.currentTarget); });
  $('acc-cta').addEventListener('click', function () { setTimeout(closeDialog, 0); });
  accForm.addEventListener('input', function () { showErr(accErr, ''); });
  accForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('acc-name').value.trim();
    var email = $('acc-email').value.trim();
    if (!name) { showErr(accErr, 'Please add your name.'); $('acc-name').focus(); return; }
    if (!emailOk(email)) { showErr(accErr, 'Please enter a valid email address.'); $('acc-email').focus(); return; }
    var label = accBtn.textContent;
    accBtn.disabled = true;
    accBtn.textContent = 'Verifying…';
    postJSON(accKind === 'hub' ? '/api/hub-access' : '/api/sim-access', { name: name, email: email })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        store('sessionStorage', ACCESS_KEY, JSON.stringify({ name: name, email: email }));
        showGranted(firstName(name));
        $('acc-cta').focus();
      })
      .catch(function () {
        showErr(accErr, 'Couldn’t verify right now. Please try again in a moment.');
      })
      .then(function () {
        accBtn.disabled = false;
        accBtn.textContent = label;
      });
  });

  /* ═══ PHOTOGRAPHY — ring, filters, bento, lightbox ═══ */
  var G = '/assets/gallery/web/photo-';
  var PHOTOS = [
    { id: '01', cap: 'Storm light', alt: 'Sunset breaking through towering storm clouds', cat: 'land', size: 'big' },
    { id: '02', cap: 'Where the wild things are', alt: 'A figure in a white raincoat walking a forest trail after rain', cat: 'nature', size: 'tall' },
    { id: '03', cap: 'Forest road', alt: 'A winding road disappearing into dense forest', cat: 'land', size: '' },
    { id: '04', cap: 'Under the peak', alt: 'A tiled-roof cottage and pool beneath a pointed green mountain', cat: 'land', size: '' },
    { id: '05', cap: 'Above the clouds', alt: 'Mist rolling over a bright green hilltop', cat: 'land', size: '' },
    { id: '06', cap: 'Reef', alt: 'Coral and small fish in clear, shallow water', cat: 'nature', size: 'wide' },
    { id: '07', cap: 'Theyyam — fire', alt: 'A Theyyam performer in a vast red headdress, flanked by flaming torches', cat: 'theyyam', size: 'tall' },
    { id: '08', cap: 'Theyyam — sparks', alt: 'A Theyyam performer dancing through sparks at dusk before a shrine', cat: 'theyyam', size: '' },
    { id: '09', cap: 'Getting ready', alt: 'Face paint being applied to a Theyyam performer before the ritual', cat: 'theyyam', size: '' },
    { id: '010', cap: 'The gaze', alt: 'Close portrait of a Theyyam performer in full face paint and silver ornaments', cat: 'theyyam', size: '' },
    { id: '011', cap: 'The crown', alt: 'A Theyyam performer beneath a towering circular red headdress', cat: 'theyyam', size: 'tall' },
    { id: '012', cap: 'Last light on the shore', alt: 'Rocky shoreline and waves under a dramatic sunset sky', cat: 'land', size: 'wide' },
    { id: '013', cap: 'Watching the surf', alt: 'Two people embracing on the rocks as waves crash at sunset', cat: 'land', size: 'wide' },
    { id: '014', cap: 'Backwater sunrise', alt: 'A lone boat cutting across still backwaters under an orange sky', cat: 'land', size: '' },
    { id: '015', cap: 'Dragonfly', alt: 'Macro of a dragonfly resting on a rope', cat: 'nature', size: '' }
  ].map(function (p) { p.src = G + p.id + '.jpg'; return p; });
  var CAT_LABEL = { land: 'LANDSCAPE', theyyam: 'THEYYAM', nature: 'NATURE' };
  var GCATS = [['all', 'All'], ['land', 'Landscapes'], ['theyyam', 'Theyyam'], ['nature', 'Nature']];
  var RING_IDS = ['01', '07', '03', '010', '02', '08', '05', '011'];
  var gcat = 'all';
  var lbList = PHOTOS;
  var lbIdx = 0;

  function byId(id) { return PHOTOS.filter(function (p) { return p.id === id; })[0]; }
  function shown() { return gcat === 'all' ? PHOTOS : PHOTOS.filter(function (p) { return p.cat === gcat; }); }

  // Ring
  var ring = $('photo-ring');
  RING_IDS.forEach(function (id, i) {
    var p = byId(id);
    var b = el('button', { type: 'button', class: 'rcard', style: 'transform: rotateY(' + i * 45 + 'deg) translateZ(250px)', 'aria-label': 'Open photo: ' + p.cap });
    b.appendChild(el('img', { src: p.src, alt: '', loading: 'lazy', decoding: 'async' }));
    b.addEventListener('click', function () { openPhoto(id, b); });
    ring.appendChild(b);
  });

  function renderGallery() {
    renderTabs($('photo-tabs'), GCATS.map(function (g) {
      var n = g[0] === 'all' ? PHOTOS.length : PHOTOS.filter(function (p) { return p.cat === g[0]; }).length;
      return { id: g[0], label: g[1] + ' · ' + n };
    }), gcat, function (id) {
      gcat = id;
      renderGallery();
      var btn = $('photo-tabs').querySelector('[aria-pressed="true"]');
      if (btn) btn.focus();
    });
    var grid = $('photo-grid');
    grid.textContent = '';
    shown().forEach(function (p) {
      var b = el('button', { type: 'button', class: 'tile' + (p.size ? ' t-' + p.size : ''), 'aria-label': 'View photo: ' + p.cap });
      b.appendChild(el('img', { src: p.src, alt: p.alt, loading: 'lazy', decoding: 'async' }));
      var cap = el('span', { class: 'cap' });
      cap.appendChild(el('span', { style: 'font-size: 15px; font-weight: 600; color: #fff' }, p.cap));
      cap.appendChild(el('span', { class: 'mono', style: 'font-size: 11px; letter-spacing: .1em; color: #B6C2D6' }, CAT_LABEL[p.cat]));
      b.appendChild(cap);
      b.addEventListener('click', function () { openPhoto(p.id, b); });
      grid.appendChild(b);
    });
  }
  renderGallery();

  // Lightbox
  var lb = $('lightbox');
  function paintLightbox() {
    var p = lbList[lbIdx];
    var img = $('lb-img');
    img.src = p.src;
    img.alt = p.alt;
    $('lb-cap').textContent = p.cap;
    $('lb-alt').textContent = p.alt;
    $('lb-pos').textContent = lbIdx + 1;
    $('lb-total').textContent = lbList.length;
  }
  function openPhoto(id, trigger) {
    var cur = shown();
    lbList = cur.some(function (p) { return p.id === id; }) ? cur : PHOTOS;
    lbIdx = Math.max(0, lbList.findIndex(function (p) { return p.id === id; }));
    paintLightbox();
    openDialog(lb, trigger, lb.querySelector('[data-close].iconbtn'));
  }
  function stepPhoto(d) {
    lbIdx = (lbIdx + d + lbList.length) % lbList.length;
    paintLightbox();
  }
  $('lb-prev').addEventListener('click', function () { stepPhoto(-1); });
  $('lb-next').addEventListener('click', function () { stepPhoto(1); });
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); stepPhoto(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); stepPhoto(1); }
  });

  /* ═══ CONTACT FORM — /api/contact ═══ */
  var form = $('contact-form');
  var formErr = $('form-err');
  var sendBtn = $('form-send');
  form.addEventListener('input', function () { showErr(formErr, ''); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      subject: form.elements.subject.value.trim(),
      message: form.elements.message.value.trim()
    };
    if (!data.name || !data.message) { showErr(formErr, 'Please add your name and a message.'); return; }
    if (!emailOk(data.email)) { showErr(formErr, 'Please enter a valid email address so I can reply.'); return; }
    showErr(formErr, '');
    $('form-sent').hidden = true;
    sendBtn.disabled = true;
    $('form-send-label').textContent = 'Sending…';
    postJSON('/api/contact', data)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        $('form-sent-name').textContent = firstName(data.name);
        $('form-sent').hidden = false;
        form.reset();
      })
      .catch(function () {
        showErr(formErr, 'Sorry — your message couldn’t be sent. Please try again, or reach me on LinkedIn.');
      })
      .then(function () {
        sendBtn.disabled = false;
        $('form-send-label').textContent = 'Send message';
      });
  });
})();
