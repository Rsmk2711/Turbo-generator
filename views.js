// =========================================================================
// PCA-PROCESS BV — ALL SCADA, ENGINEERING & TRAINING VIEWS (views.js)
// =========================================================================

let activeTrendPreset = 'default';
let trendSignalsEnabled = {
  speed: true, power: true, header: true, ext: true,
  hpv: false, lpv: false, inlet: false, lp: false,
  varQ: false, freq: false, volt: false, oil: false,
  cond: false, ttv: false, angle: false, gridImp: false
};
const TREND_DEFS = [
  { key: 'speed', label: 'Shaft speed', unit: 'rpm', range: [0, 3600], color: '#2563eb' },
  { key: 'power', label: 'Active power', unit: 'MW', range: [-2, 32], color: '#d97706' },
  { key: 'header', label: 'Header', unit: 'barg', range: [5.3, 6.8], color: '#16a34a' },
  { key: 'ext', label: 'Extraction', unit: 't/h', range: [0, 100], color: '#7c3aed' },
  { key: 'hpv', label: 'HP valve', unit: '%', range: [0, 100], color: '#0284c7' },
  { key: 'lpv', label: 'LP valve', unit: '%', range: [0, 100], color: '#0d9488' },
  { key: 'inlet', label: 'HP steam', unit: 't/h', range: [0, 160], color: '#ea580c' },
  { key: 'lp', label: 'LP steam', unit: 't/h', range: [0, 130], color: '#3b82f6' },
  { key: 'varQ', label: 'Reactive power', unit: 'MVAr', range: [-15, 15], color: '#be185d' },
  { key: 'freq', label: 'Generator freq', unit: 'Hz', range: [47, 53], color: '#4f46e5' },
  { key: 'volt', label: 'Terminal volt', unit: 'kV', range: [0, 14], color: '#0f766e' },
  { key: 'oil', label: 'Oil pressure', unit: 'barg', range: [0, 4], color: '#65a30d' },
  { key: 'cond', label: 'Condenser', unit: 'kPa', range: [0, 105], color: '#0369a1' },
  { key: 'ttv', label: 'Trip valve', unit: '%', range: [0, 100], color: '#dc2626' },
  { key: 'angle', label: 'Phase angle', unit: 'deg', range: [-180, 180], color: '#9333ea' },
  { key: 'gridImp', label: 'Grid import', unit: 'MW', range: [-28, 28], color: '#475569' }
];

const GLOSSARY_TERMS = [
  { tag: 'PF · cos φ', cat: 'Power & units', title: 'Power factor', badge: () => sim.pf.toFixed(3) + (sim.reactivePower >= 0 ? ' lag' : ' lead'), desc: 'The ratio |P| / S shows how much apparent power delivers active power. For this balanced sinusoidal model it equals cos φ.' },
  { tag: 'φ', cat: 'Power & units', title: 'Voltage–current angle', badge: () => sim.phiDeg.toFixed(2) + '°', desc: 'The phase of terminal voltage relative to outgoing current. Positive φ means lagging current when generating.' },
  { tag: 'P · MW', cat: 'Power & units', title: 'Active power · megawatts', badge: () => sim.activePower.toFixed(2) + ' MW', desc: 'Net electrical work per second at G-101. Steam admission determines the shaft power available to the generator.' },
  { tag: 'Q · MVAr', cat: 'Power & units', title: 'Reactive power · megavolt-amperes reactive', badge: () => (sim.reactivePower >= 0 ? '+' : '') + sim.reactivePower.toFixed(2) + ' MVAr', desc: 'Energy cycles between the source and magnetic or electric fields. Positive Q supplies the bus; negative Q absorbs.' },
  { tag: 'S · MVA', cat: 'Power & units', title: 'Apparent power · megavolt-amperes', badge: () => sim.apparentPower.toFixed(2) + ' MVA', desc: 'S = √(P² + Q²). Voltage and current determine equipment loading.' },
  { tag: 'I · A · kA', cat: 'Power & units', title: 'Line current · amperes', badge: () => sim.lineCurrent + ' A', desc: 'Current in each line of a balanced three-phase generator: I = 1000 × S / (√3 × V_kV).' },
  { tag: 'Lag · Lead', cat: 'Machine & controls', title: 'Lagging and leading generator current', badge: () => sim.reactivePower >= 0 ? 'Lagging' : 'Leading', desc: 'In generating service, lagging current corresponds to overexcitation (supplying Q); leading corresponds to underexcitation.' },
  { tag: 'AVR', cat: 'Machine & controls', title: 'Automatic Voltage Regulator', badge: () => sim.avrMode, desc: 'Adjusts EX-101 brushless exciter field current to regulate terminal voltage or reactive power.' },
  { tag: '52-G / 52-U', cat: 'Grid & sync', title: 'Generator & Utility Tie Breakers', badge: () => (sim.b52G ? '52-G CLSD' : '52-G OPEN') + ' · ' + (sim.b52U ? '52-U CLSD' : '52-U OPEN'), desc: '52-G connects G-101 to the 11 kV plant bus. 52-U connects plant bus to the utility grid.' },
  { tag: 'ANSI 25', cat: 'Grid & sync', title: 'Synchroscope & Sync Check', badge: () => Math.abs(sim.slipHz) < 0.1 ? 'Locked' : 'Slip ' + sim.slipHz.toFixed(2) + ' Hz', desc: 'Verifies phase angle (±10°), slip (±0.10 Hz), and voltage (±5%) before closing 52-G or 52-U.' },
  { tag: 'OEL / UEL', cat: 'Protection', title: 'Over- & Under-Excitation Limiters', badge: () => 'Clear', desc: 'Protects rotor field thermal limits (OEL) and stator core end-heating / stability limits (UEL).' },
  { tag: '81 / 27 / 59', cat: 'Protection', title: 'Island Frequency & Voltage Trips', badge: () => sim.gridFreq.toFixed(2) + ' Hz', desc: 'Trips 52-G if island frequency leaves 47.5–52 Hz for >1.5 s or voltage deviates >15%.' }
];

let glossaryFilter = 'All';

function openView(id) {
  sim.dcsOpen = false;
  sim.activeView = id;
  document.querySelectorAll('.view-pane').forEach(p => p.classList.add('hidden'));
  const tgt = document.getElementById('view-' + id);
  if (tgt) tgt.classList.remove('hidden');
  document.querySelectorAll('#nav-tabs .nav-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === id));
  document.querySelectorAll('#ftr-nav button').forEach(b => b.classList.toggle('ftr-active', b.dataset.tab === id));
  if (id === '3d' && window.resize3D) setTimeout(window.resize3D, 30);
  updateAllUI();
}

function toggleDCS() {
  sim.dcsOpen = !sim.dcsOpen;
  if (sim.dcsOpen) {
    document.querySelectorAll('.view-pane').forEach(p => p.classList.add('hidden'));
    document.getElementById('view-dcs').classList.remove('hidden');
  } else {
    openView(sim.activeView);
  }
  updateAllUI();
}

function togglePresentMode() {
  sim.presentMode = !sim.presentMode;
  document.getElementById('btn-present').classList.toggle('bg-[#0066cc]', sim.presentMode);
  document.getElementById('btn-present').classList.toggle('text-white', sim.presentMode);
  document.getElementById('left-equip-sidebar').classList.toggle('hidden', sim.presentMode);
  document.getElementById('right-ctrl-sidebar').classList.toggle('hidden', sim.presentMode);
  if (window.resize3D) setTimeout(window.resize3D, 40);
}

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function updateAllUI() {
  const pfType = sim.reactivePower >= 0 ? 'lag' : 'lead';
  const modeStr = sim.tripped ? 'TRIPPED · ESD ACTIVE'
    : (sim.b52G && sim.b52U ? 'Unit running · grid parallel'
    : (sim.b52G && !sim.b52U ? 'Unit running · island' : 'Unit running · no-load'));
  const gridBadgeStr = sim.tripped ? 'ESD Tripped' : (sim.b52U ? 'Grid parallel' : 'Island');
  const gridExport = sim.activePower - sim.plantDemand;
  const exportStr = gridExport >= 0 ? `${gridExport.toFixed(2)} MW export` : `${Math.abs(gridExport).toFixed(2)} MW import`;

  // Header
  setText('hdr-clock', formatClock(sim.elapsedSec));
  const aCount = sim.alarms.length;
  const aBtn = document.getElementById('hdr-alarms-btn');
  if (aBtn) {
    aBtn.textContent = `Alarms ${aCount}`;
    aBtn.className = aCount > 0
      ? 'px-2.5 py-1 rounded-md bg-rose-600 text-white text-[11px] font-bold transition-colors'
      : 'px-2.5 py-1 rounded-md bg-slate-100 border border-[#d6dde5] text-slate-700 text-[11px] font-bold transition-colors';
  }

  // Footer
  const ftrSum = document.getElementById('ftr-summary');
  if (ftrSum) {
    if (sim.tripped) {
      ftrSum.textContent = `ESD TRIPPED · ${Math.round(sim.speed)} rpm`;
      ftrSum.className = 'px-2.5 py-0.5 rounded bg-rose-100 text-rose-800 mono font-bold text-[11px]';
    } else if (!sim.b52U) {
      ftrSum.textContent = `Utility tie open · Island`;
      ftrSum.className = 'px-2.5 py-0.5 rounded bg-rose-100 text-rose-800 mono font-bold text-[11px]';
    } else {
      ftrSum.textContent = `Grid parallel · ${Math.round(sim.speed)} rpm · ${sim.activePower.toFixed(2)} MW`;
      ftrSum.className = 'px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800 mono font-bold text-[11px]';
    }
  }

  // 3D Left Sidebar Live Values
  setText('lv-speed', Math.round(sim.speed) + ' rpm');
  setText('lv-mw', sim.activePower.toFixed(2) + ' MW');
  setText('lv-mvar', sim.reactivePower.toFixed(1) + ' MVAr');
  setText('lv-mva', sim.apparentPower.toFixed(2) + ' MVA');
  setText('lv-inlet', sim.inletSteam.toFixed(1) + ' t/h');
  setText('lv-ext', sim.extFlow.toFixed(1) + ' t/h');
  setText('lv-lp', sim.lpExhaust.toFixed(1) + ' t/h');
  setText('lv-proc', sim.extFlow.toFixed(1) + ' t/h');
  setText('lv-hdr', sim.headerPress.toFixed(2) + ' barg');
  setText('lv-lube', sim.lubeOil.toFixed(2) + ' barg');

  // 3D Viewport Floating Telemetry
  const hPill = document.getElementById('hud-status-pill');
  if (hPill) {
    hPill.textContent = modeStr;
    hPill.className = sim.tripped ? 'px-3 py-1 rounded-md bg-rose-600 text-white text-[11px] font-bold shadow-sm'
      : (!sim.b52U ? 'px-3 py-1 rounded-md bg-emerald-600 text-white text-[11px] font-bold shadow-sm'
      : 'px-3 py-1 rounded-md bg-[#16803c] text-white text-[11px] font-bold shadow-sm');
  }
  setText('hud-speed', Math.round(sim.speed) + ' rpm');
  setText('hud-hz', `${sim.gridFreq.toFixed(2)} Hz · ${(sim.speed / 60).toFixed(1)} r/s`);
  setText('hud-mw', sim.activePower.toFixed(2) + ' MW');
  setText('hud-mvar', sim.reactivePower.toFixed(2) + ' MVAr');
  setText('hud-ext', sim.extFlow.toFixed(1) + ' t/h');
  setText('hud-hdr-p', sim.headerPress.toFixed(2) + ' barg');

  // Flow Legend Pill
  setText('fl-in', sim.inletSteam.toFixed(1) + ' t/h');
  setText('fl-ext', sim.extFlow.toFixed(1) + ' t/h');
  setText('fl-lp', sim.lpExhaust.toFixed(1) + ' t/h');
  setText('fl-proc', sim.extFlow.toFixed(1) + ' t/h');

  // Bottom 6 Control Loop Strip
  setText('lp-sc-val', Math.round(sim.speed) + ' rpm');
  setText('lp-sc-mode', sim.b52U ? 'LOAD' : 'SPEED');
  setText('lp-sc-sp', Math.round(sim.speedTarget));
  setText('lp-52g-val', sim.activePower.toFixed(2) + ' MW');
  setText('lp-52g-st', sim.b52G ? 'CLSD' : 'OPEN');
  setText('lp-52g-sp', sim.loadDemand.toFixed(2));
  setText('lp-fc-val', sim.extFlow.toFixed(1) + ' t/h');
  setText('lp-fc-sp', sim.extDemand.toFixed(1));
  setText('lp-pc-val', sim.headerPress.toFixed(2) + ' barg');
  setText('lp-pc-sp', sim.headerPress.toFixed(2));
  setText('lp-gv-val', sim.hpValve.toFixed(1) + ' %');
  setText('lp-gv-cmd', sim.hpValve.toFixed(1));
  setText('lp-ecv-val', sim.lpValve.toFixed(1) + ' %');
  setText('lp-ecv-cmd', sim.lpValve.toFixed(1));

  // Right Sidebar
  const rsDot = document.getElementById('rs-dot');
  if (rsDot) rsDot.className = sim.tripped ? 'w-2 h-2 rounded-full bg-rose-600' : 'w-2 h-2 rounded-full bg-emerald-500';
  setText('rs-mode-title', gridBadgeStr);
  setText('rs-mode-sub', sim.tripped ? 'Latched trip: ' + sim.firstOut : (sim.b52U ? '5009 following grid dispatch.' : '52-U open. Frequency control.'));
  setText('rs-export-txt', exportStr);
  setText('rs-actual-proc', sim.extFlow.toFixed(1) + ' t/h');
  setText('rs-load-title', sim.b52U ? 'STG dispatch' : 'Local demand');

  // Update View-Specific Panels
  if (sim.activeView === 'pid' || sim.dcsOpen) updatePIDAndDCS();
  if (sim.activeView === 'w5009') updateWoodward5009();
  if (sim.activeView === 'extmap') drawExtractionMaps();
  if (sim.activeView === 'gridsync') updateGridSync();
  if (sim.activeView === 'varpower') drawVarPowerTriangle();
  if (sim.activeView === 'capability') drawCapabilityAndWaves();
  if (sim.activeView === 'elecguide') { renderGlossary(); drawPhasorDiagram(); }
  if (sim.activeView === 'startup') updateStartupView();
  if (sim.activeView === 'esd') updateESDView();
  if (sim.activeView === 'balances') updateBalancesView();
  if (sim.activeView === 'trends') drawTrendsChart();
  if (sim.activeView === 'alarms') updateAlarmsView();
}

function updatePIDAndDCS() {
  const pfType = sim.reactivePower >= 0 ? 'lag' : 'lead';
  const prefixes = ['pid-', 'dcs-'];
  prefixes.forEach(px => {
    setText(px + 'inlet', sim.inletSteam.toFixed(1) + ' t/h');
    setText(px + 'inlet2', sim.inletSteam.toFixed(1) + ' t/h');
    setText(px + 'inlet3', sim.inletSteam.toFixed(1) + ' t/h');
    setText(px + 'ext', sim.extFlow.toFixed(1) + ' t/h');
    setText(px + 'ext2', sim.extFlow.toFixed(1) + ' t/h');
    setText(px + 'ext3', sim.extFlow.toFixed(1) + ' t/h');
    setText(px + 'lp', sim.lpExhaust.toFixed(1) + ' t/h');
    setText(px + 'lp2', sim.lpExhaust.toFixed(1) + ' t/h');
    setText(px + 'gv', sim.hpValve.toFixed(1) + ' %');
    setText(px + 'ecv', sim.lpValve.toFixed(1) + ' %');
    setText(px + 'ttv', sim.ttv.toFixed(0) + ' %');
    setText(px + 'spd', Math.round(sim.speed) + ' rpm');
    setText(px + 'spd2', Math.round(sim.speed) + ' rpm');
    setText(px + 'mw', sim.activePower.toFixed(2) + ' MW');
    setText(px + 'shaft', sim.shaftPower.toFixed(2) + ' MW');
    setText(px + 'hdr', sim.headerPress.toFixed(2) + ' barg');
    setText(px + 'cond', sim.condPress.toFixed(1) + ' kPa abs');
    setText(px + 'mvar', sim.reactivePower.toFixed(2) + ' MVAr');
    setText(px + 'pf', sim.pf.toFixed(3) + ' ' + pfType);
    setText(px + '52g-txt', sim.b52G ? 'CLOSED' : 'OPEN');
    setText(px + '52u-txt', sim.b52U ? 'CLOSED' : 'OPEN');
    setText(px + 'ips-txt', sim.tripped ? 'TRIPPED' : 'NO TRIP');
    setText(px + 'hv-txt', sim.hv101Open ? 'OPEN' : 'CLOSED');
    setText(px + 'plant-load', sim.plantDemand.toFixed(2) + ' MW');
  });
  // DCS header & meters
  setText('dcs-bar-hp', Math.round(sim.hpValve) + '%');
  setText('dcs-bar-lp', Math.round(sim.lpValve) + '%');
  const hpFill = document.getElementById('dcs-fill-hp'); if (hpFill) hpFill.style.height = sim.hpValve + '%';
  const lpFill = document.getElementById('dcs-fill-lp'); if (lpFill) lpFill.style.height = sim.lpValve + '%';
  setText('dcs-alarm-bar', sim.alarms.length > 0 ? `${sim.alarms.length} active · ${sim.alarms[0]}` : 'No active alarms');
  const dcsAlm = document.getElementById('dcs-alarm-strip');
  if (dcsAlm) dcsAlm.className = sim.alarms.length > 0 ? 'h-7 px-3 flex items-center justify-between text-[11px] bg-amber-100 border-t border-amber-300 text-amber-950 font-semibold shrink-0' : 'h-7 px-3 flex items-center justify-between text-[11px] bg-[#e2e8f0] border-t border-slate-300 text-slate-700 shrink-0';
}

function updateWoodward5009() {
  setText('w-spd', Math.round(sim.speed) + ' rpm');
  setText('w-spd-big', Math.round(sim.speed));
  setText('w-hz', sim.gridFreq.toFixed(2) + ' Hz');
  setText('w-mw', sim.activePower.toFixed(3) + ' MW');
  setText('w-hp-top', `HP ${sim.hpValve.toFixed(1)}% | ${sim.inletSteam.toFixed(1)} t/h`);
  setText('w-ext-top', `Ext. ${sim.extFlow.toFixed(1)} t/h`);
  setText('w-lp-top', `LP ${sim.lpValve.toFixed(1)}% | ${sim.lpExhaust.toFixed(1)} t/h`);
  setText('w-ttv-val', sim.ttv.toFixed(1) + ' %');
  setText('w-status', sim.tripped ? 'TRIPPED' : (sim.b52U ? 'Grid parallel' : 'Island'));
  setText('w-step', sim.tripped ? 'TRIP' : (sim.speed > 2900 ? 'RUN' : 'ROLL'));
  setText('w-firstout', sim.firstOut === 'None' ? 'No shutdown recorded' : 'FIRST-OUT: ' + sim.firstOut);
  const ttvBar = document.getElementById('w-ttv-bar'); if (ttvBar) ttvBar.style.width = sim.ttv + '%';
  const spdBar = document.getElementById('w-spd-bar'); if (spdBar) spdBar.style.width = Math.min(100, (sim.speed / 3600) * 100) + '%';
  const wheel = document.getElementById('w-rotor-wheel');
  if (wheel) wheel.style.transform = `rotate(${(sim.elapsedSec * (sim.speed / 3000) * 120) % 360}deg)`;
}

function drawExtractionMaps() {
  const c1 = document.getElementById('canvas-extmap'), c2 = document.getElementById('canvas-vlvmap');
  if (!c1 || !c2) return;
  const ctx1 = c1.getContext('2d'), w = c1.width, h = c1.height;
  ctx1.clearRect(0, 0, w, h);
  ctx1.strokeStyle = '#e2e8f0'; ctx1.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const y = 24 + (i / 5) * (h - 60); ctx1.beginPath(); ctx1.moveTo(52, y); ctx1.lineTo(w - 25, y); ctx1.stroke();
    ctx1.fillStyle = '#64748b'; ctx1.font = '10px JetBrains Mono'; ctx1.fillText(200 - i * 40, 22, y + 4);
  }
  for (let i = 0; i <= 8; i++) {
    const x = 52 + (i / 8) * (w - 77); ctx1.beginPath(); ctx1.moveTo(x, 24); ctx1.lineTo(x, h - 36); ctx1.stroke();
    ctx1.fillText(i * 5, x - 5, h - 18);
  }
  const mapX1 = p => 52 + (p / 40) * (w - 77);
  const mapY1 = m => (h - 36) - (m / 200) * (h - 60);

  // Shaded Willans Envelope
  ctx1.fillStyle = 'rgba(20, 184, 166, 0.14)';
  ctx1.beginPath();
  ctx1.moveTo(mapX1(8), mapY1(70)); ctx1.lineTo(mapX1(29.3), mapY1(145.3));
  ctx1.lineTo(mapX1(30), mapY1(120)); ctx1.lineTo(mapX1(8), mapY1(40));
  ctx1.closePath(); ctx1.fill();

  // Contour lines (Ext 0..75 t/h)
  [0, 15, 30, 42, 60, 75].forEach(ext => {
    ctx1.strokeStyle = ext === 75 ? '#1d4ed8' : '#0f766e';
    ctx1.lineWidth = ext === 75 ? 2 : 1.3;
    ctx1.beginPath();
    ctx1.moveTo(mapX1(8), mapY1(40 + ext * 0.42));
    ctx1.lineTo(mapX1(29.3), mapY1(107.6 + ext * 0.503));
    ctx1.stroke();
  });
  // Page 8 Diamond Anchor
  const dx = mapX1(29.3), dy = mapY1(145.3);
  ctx1.fillStyle = '#e879f9'; ctx1.strokeStyle = '#1e293b'; ctx1.lineWidth = 2;
  ctx1.beginPath(); ctx1.moveTo(dx, dy - 7); ctx1.lineTo(dx + 7, dy); ctx1.lineTo(dx, dy + 7); ctx1.lineTo(dx - 7, dy); ctx1.closePath(); ctx1.fill(); ctx1.stroke();
  // Live Orange Point
  ctx1.fillStyle = '#f97316';
  ctx1.beginPath(); ctx1.arc(mapX1(sim.shaftPower), mapY1(sim.inletSteam), 6, 0, Math.PI * 2); ctx1.fill(); ctx1.stroke();

  // 5009 Valve Map
  const ctx2 = c2.getContext('2d');
  ctx2.clearRect(0, 0, w, h);
  ctx2.strokeStyle = '#e2e8f0'; ctx2.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const y = 24 + (i / 5) * (h - 60); ctx2.beginPath(); ctx2.moveTo(52, y); ctx2.lineTo(w - 25, y); ctx2.stroke();
    ctx2.fillStyle = '#64748b'; ctx2.font = '10px JetBrains Mono'; ctx2.fillText(100 - i * 20, 22, y + 4);
  }
  const mapX2 = s => 52 + (s / 100) * (w - 77);
  const mapY2 = v => (h - 36) - (v / 100) * (h - 60);
  ctx2.fillStyle = 'rgba(20, 184, 166, 0.14)';
  ctx2.beginPath();
  ctx2.moveTo(mapX2(0), mapY2(0)); ctx2.lineTo(mapX2(40), mapY2(56)); ctx2.lineTo(mapX2(100), mapY2(98));
  ctx2.lineTo(mapX2(100), mapY2(71)); ctx2.lineTo(mapX2(0), mapY2(0));
  ctx2.closePath(); ctx2.fill(); ctx2.strokeStyle = '#0f766e'; ctx2.lineWidth = 1.6; ctx2.stroke();

  const spdPct = Math.min(100, (sim.shaftPower / 29.3) * 100);
  ctx2.fillStyle = '#f97316'; ctx2.strokeStyle = '#1e293b'; ctx2.lineWidth = 2;
  ctx2.beginPath(); ctx2.arc(mapX2(spdPct), mapY2(sim.hpValve), 6, 0, Math.PI * 2); ctx2.fill(); ctx2.stroke();
}

function updateGridSync() {
  const pfType = sim.reactivePower >= 0 ? 'lag' : 'lead';
  setText('gs-p', sim.activePower.toFixed(2) + ' MW');
  setText('gs-q', sim.reactivePower.toFixed(2) + ' MVAr');
  setText('gs-s', sim.apparentPower.toFixed(2) + ' MVA');
  setText('gs-pf', sim.pf.toFixed(3) + ' ' + pfType);
  setText('gs-i', sim.lineCurrent + ' A');
  setText('gs-spd', sim.speed.toFixed(1) + ' rpm');
  setText('gs-field', sim.fieldCurr.toFixed(2) + '%');
  setText('gs-angle', sim.synchAngle.toFixed(1) + '°');
  setText('gs-slip', sim.slipHz.toFixed(3) + ' Hz');
  setText('gs-lock-lbl', (sim.b52G && sim.b52U) ? 'Locked' : (Math.abs(sim.slipHz) < 0.05 ? 'In limits' : 'Slipping'));
  const needle = document.getElementById('gs-needle');
  if (needle) needle.setAttribute('transform', `rotate(${sim.synchAngle.toFixed(1)},110,110)`);
}

function drawVarPowerTriangle() {
  const pfType = sim.reactivePower >= 0 ? 'lag' : 'lead';
  setText('vp-p', sim.activePower.toFixed(2) + ' MW');
  setText('vp-q', (sim.reactivePower >= 0 ? '+' : '') + sim.reactivePower.toFixed(2) + ' MVAr');
  setText('vp-s', sim.apparentPower.toFixed(2) + ' MVA');
  setText('vp-pf', sim.pf.toFixed(3) + ' ' + pfType);
  setText('vp-phi', sim.phiDeg.toFixed(1) + '°');
  setText('vp-i', sim.lineCurrent + ' A');
  const c = document.getElementById('canvas-vartri');
  if (!c) return;
  const ctx = c.getContext('2d'), w = c.width, h = c.height;
  ctx.clearRect(0, 0, w, h);
  const ox = 56, oy = h / 2;
  const mapX = p => ox + (p / 32) * (w - 90);
  const mapY = q => oy - (q / 15) * (h * 0.42);
  ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(ox, 20); ctx.lineTo(ox, h - 20); ctx.moveTo(ox, oy); ctx.lineTo(w - 25, oy); ctx.stroke();

  const px = mapX(sim.activePower), qy = mapY(sim.reactivePower);
  ctx.fillStyle = 'rgba(20, 184, 166, 0.16)';
  ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, oy); ctx.lineTo(px, qy); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, oy); ctx.stroke();
  ctx.strokeStyle = '#be185d'; ctx.beginPath(); ctx.moveTo(px, oy); ctx.lineTo(px, qy); ctx.stroke();
  ctx.strokeStyle = '#0f766e'; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(px, qy); ctx.stroke();
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(px, qy, 5, 0, Math.PI * 2); ctx.fill();
}

function drawCapabilityAndWaves() {
  const pfType = sim.reactivePower >= 0 ? 'lag' : 'lead';
  setText('cap-p', sim.activePower.toFixed(2) + ' MW');
  setText('cap-q', (sim.reactivePower >= 0 ? '+' : '') + sim.reactivePower.toFixed(2) + ' MVAr');
  setText('cap-s', sim.apparentPower.toFixed(2) + ' MVA');
  setText('cap-pf', sim.pf.toFixed(3) + ' ' + pfType);

  const c = document.getElementById('canvas-cap');
  if (c) {
    const ctx = c.getContext('2d'), w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    const mapX = q => 60 + ((q + 25) / 50) * (w - 100);
    const mapY = p => (h - 42) - (p / 34) * (h - 70);
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
    for (let q = -25; q <= 25; q += 5) {
      const x = mapX(q); ctx.beginPath(); ctx.moveTo(x, 28); ctx.lineTo(x, h - 42); ctx.stroke();
      ctx.fillStyle = '#64748b'; ctx.font = '10px JetBrains Mono'; ctx.fillText(q, x - 6, h - 24);
    }
    for (let p = 0; p <= 30; p += 5) {
      const y = mapY(p); ctx.beginPath(); ctx.moveTo(60, y); ctx.lineTo(w - 40, y); ctx.stroke();
      ctx.fillText(p, 35, y + 4);
    }
    // 30 MVA Stator circle (dashed green)
    ctx.strokeStyle = '#0f766e'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let a = -0.8; a <= 0.8; a += 0.05) {
      const q = 30 * Math.sin(a), p = 30 * Math.cos(a);
      if (a === -0.8) ctx.moveTo(mapX(q), mapY(p)); else ctx.lineTo(mapX(q), mapY(p));
    }
    ctx.stroke(); ctx.setLineDash([]);
    // UEL (purple) & OEL (orange) & Flat turbine cap (28.42 MW)
    ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(mapX(-17), mapY(0)); ctx.quadraticCurveTo(mapX(-15), mapY(18), mapX(-8.55), mapY(28.42)); ctx.stroke();
    ctx.strokeStyle = '#c2410c';
    ctx.beginPath(); ctx.moveTo(mapX(21.5), mapY(0)); ctx.quadraticCurveTo(mapX(20), mapY(18), mapX(9.6), mapY(28.42)); ctx.stroke();
    ctx.strokeStyle = '#1e3a8a';
    ctx.beginPath(); ctx.moveTo(mapX(-8.55), mapY(28.42)); ctx.lineTo(mapX(9.6), mapY(28.42)); ctx.stroke();
    // Operating point
    const ox = mapX(sim.reactivePower), oy = mapY(sim.activePower);
    ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(mapX(0), mapY(0)); ctx.lineTo(ox, oy); ctx.stroke();
    ctx.fillStyle = '#0284c7'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ox, oy, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  const cw = document.getElementById('canvas-waves');
  if (cw) {
    const ctx = cw.getContext('2d'), w = cw.width, h = cw.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#cbd5e1'; ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    const phi = (sim.phiDeg * Math.PI) / 180;
    const phase = sim.elapsedSec * 2;
    ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const y = h / 2 - Math.sin((x / w) * Math.PI * 4 + phase) * (h * 0.36);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const y = h / 2 - Math.sin((x / w) * Math.PI * 4 + phase - phi) * (h * 0.28 * Math.min(1.1, sim.apparentPower / 30));
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function renderGlossary() {
  const box = document.getElementById('glossary-list');
  if (!box) return;
  const q = (document.getElementById('glossary-search')?.value || '').toLowerCase();
  const rows = GLOSSARY_TERMS.filter(t => (glossaryFilter === 'All' || t.cat === glossaryFilter) && (t.tag.toLowerCase().includes(q) || t.title.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q)));
  box.innerHTML = rows.map(t => `
    <div class="p-2.5 border-b border-slate-100">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2"><span class="mono text-[10.5px] font-bold text-[#0066cc]">${t.tag}</span><span class="text-xs font-bold text-slate-800">${t.title}</span></div>
        <span class="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 mono text-[10.5px] font-bold text-emerald-800">${t.badge()}</span>
      </div>
      <div class="text-[11px] text-slate-600 mt-1 leading-snug">${t.desc}</div>
    </div>
  `).join('');
}

function setGlossaryFilter(cat) {
  glossaryFilter = cat;
  document.querySelectorAll('.glos-cat').forEach(b => {
    const act = b.textContent === cat;
    b.className = act ? 'glos-cat px-2.5 py-1 rounded-md bg-[#0066cc] text-white text-[11px] font-semibold' : 'glos-cat px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold';
  });
  renderGlossary();
}

function drawPhasorDiagram() {
  setText('eg-s', sim.apparentPower.toFixed(2) + ' MVA');
  setText('eg-pf', sim.pf.toFixed(4));
  setText('eg-i', sim.lineCurrent + ' A');
  setText('eg-phi', 'φ ' + sim.phiDeg.toFixed(2) + '°');
  const c = document.getElementById('canvas-phasor');
  if (!c) return;
  const ctx = c.getContext('2d'), w = c.width, h = c.height, cx = w / 2, cy = h / 2, R = 68;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = '#cbd5e1'; ctx.setLineDash([3, 3]);
  [R * 0.5, R].forEach(r => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); });
  ctx.setLineDash([]);
  // Voltage phasor along +X
  ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R, cy); ctx.stroke();
  ctx.fillStyle = '#0369a1'; ctx.font = 'bold 11px Inter'; ctx.fillText('V', cx + R + 6, cy + 4);
  // Current phasor at -phi (lagging below +X)
  const rad = (sim.phiDeg * Math.PI) / 180;
  const ix = cx + Math.cos(rad) * (R * 0.72), iy = cy + Math.sin(rad) * (R * 0.72);
  ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ix, iy); ctx.stroke();
}

function updateStartupView() {
  setText('su-oil', sim.lubeOil.toFixed(2) + ' barg');
  setText('su-cond', sim.condPress.toFixed(1) + ' kPa abs');
  setText('su-ttv', sim.ttv.toFixed(1) + '%');
  setText('su-spd', Math.round(sim.speed) + ' rpm');
  setText('su-in', sim.inletSteam.toFixed(1) + ' t/h');
  setText('su-ext', sim.extFlow.toFixed(1) + ' t/h');
  setText('su-lp', sim.lpExhaust.toFixed(1) + ' t/h');
  const perms = [
    ['Trip reset', !sim.tripped],
    ['Hydraulic oil ≥ 2.5 barg', sim.lubeOil >= 2.5],
    ['Condenser ≤ 15 kPa abs', sim.condPress <= 15],
    ['HV-101 open', sim.hv101Open],
    ['Turning gear disengaged', !sim.turningGear],
    ['TTV-101 ≥ 95% open', sim.ttv >= 95],
    ['Two speed pickups and two kernels healthy', [sim.faults.speedA, sim.faults.speedB, sim.faults.speedC].filter(Boolean).length < 2]
  ];
  const tb = document.getElementById('su-perm-list');
  if (tb) {
    tb.innerHTML = perms.map(([lbl, ok]) => `
      <div class="flex justify-between py-1.5 border-b border-slate-100 text-xs">
        <span class="text-slate-700">${lbl}</span>
        <span class="font-bold ${ok ? 'text-emerald-600' : 'text-amber-600'}">● ${ok ? 'Met' : 'Wait'}</span>
      </div>
    `).join('');
  }
}

function updateESDView() {
  const b = document.getElementById('esd-banner'), bt = document.getElementById('esd-banner-txt');
  if (b && bt) {
    b.className = sim.tripped ? 'p-3 rounded-lg border border-rose-300 bg-rose-50 flex items-center justify-between' : 'p-3 rounded-lg border border-emerald-200 bg-emerald-50 flex items-center justify-between';
    bt.textContent = sim.tripped ? `TRIP LATCHED — First-out: ${sim.firstOut}` : 'No latched trip · Protection monitoring';
    bt.className = sim.tripped ? 'text-xs font-bold text-rose-900' : 'text-xs font-bold text-emerald-900';
  }
  const badSpd = 3 - [sim.faults.speedA, sim.faults.speedB, sim.faults.speedC].filter(Boolean).length;
  const badKrn = 3 - [sim.faults.kernelA, sim.faults.kernelB, sim.faults.kernelC].filter(Boolean).length;
  const rows = [
    ['5009 overspeed', Math.round(sim.speed) + ' rpm', '≥ 3,300 rpm', sim.speed >= 3300],
    ['Independent overspeed', Math.round(sim.speed) + ' rpm', '≥ 3,360 rpm', sim.speed >= 3360],
    ['Speed pickups', `${badSpd} of 3`, 'Fewer than two valid', badSpd < 2],
    ['TMR kernels', `${badKrn} of 3`, 'Fewer than two healthy', badKrn < 2],
    ['Hydraulic oil', sim.lubeOil.toFixed(2) + ' barg', '< 1.8 barg', sim.lubeOil < 1.8],
    ['Condenser pressure', sim.condPress.toFixed(1) + ' kPa abs', '≥ 28 kPa abs', sim.condPress >= 28],
    ['Bearing vibration', sim.vibration.toFixed(1) + ' mm/s', '≥ 11 mm/s', sim.vibration >= 11],
    ['Inlet isolation', sim.hv101Open ? 'Open' : 'Closed', 'HV-101 closed', !sim.hv101Open],
    ['Trip valve command', sim.ttv.toFixed(0) + '%', 'Closed outside roll', sim.tripped],
    ['Critical speed dwell', sim.critDwell.toFixed(1) + ' s', '> 8 s in critical band', sim.critDwell > 8],
    ['32 · Reverse power', sim.activePower.toFixed(2) + ' MW', '< -0.25 MW for > 2 s', sim.activePower < -0.25],
    ['81 · Island frequency', sim.gridFreq.toFixed(2) + ' Hz', 'Outside 47.5–52 Hz', !sim.b52U && (sim.gridFreq < 47.5 || sim.gridFreq > 52)]
  ];
  const tb = document.getElementById('esd-tbody');
  if (tb) {
    tb.innerHTML = rows.map(([c, l, crit, trip]) => `
      <tr class="hover:bg-slate-50">
        <td class="py-1.5 font-medium text-slate-800">${c}</td>
        <td class="py-1.5 mono font-semibold text-slate-900">${l}</td>
        <td class="py-1.5 text-slate-500">${crit}</td>
        <td class="py-1.5 text-right font-bold ${trip ? 'text-rose-600' : 'text-emerald-600'}">● ${trip ? 'TRIP' : 'Clear'}</td>
      </tr>
    `).join('');
  }
}

function updateBalancesView() {
  setText('bal-vhp', sim.inletSteam.toFixed(2) + ' t/h');
  setText('bal-hp-mw', sim.hpWork.toFixed(2) + ' MW');
  setText('bal-lp-mw', sim.lpWork.toFixed(2) + ' MW');
  setText('bal-ext', sim.extFlow.toFixed(2) + ' t/h');
  setText('bal-lp-flow', sim.lpExhaust.toFixed(2) + ' t/h');
  setText('bal-lp-flow2', sim.lpExhaust.toFixed(2) + ' t/h');
  setText('bal-shaft', sim.shaftPower.toFixed(2) + ' MW');
  setText('bal-gen', sim.activePower.toFixed(2) + ' MW');
  setText('bal-t-vhp', sim.inletSteam.toFixed(3) + ' t/h');
  setText('bal-t-ext', sim.extFlow.toFixed(3) + ' t/h');
  setText('bal-t-lp', sim.lpExhaust.toFixed(3) + ' t/h');
  setText('bal-t-hdr', sim.headerPress.toFixed(3) + ' barg');
  setText('bal-t-spd', sim.speed.toFixed(3) + ' rpm');
  setText('bal-t-elec', sim.activePower.toFixed(3) + ' MW');
}

function updateAlarmsView() {
  const list = document.getElementById('alm-active-list');
  if (list) {
    list.innerHTML = sim.alarms.length === 0
      ? '<div class="text-xs text-emerald-700 font-semibold py-2">● No active plant alarms</div>'
      : sim.alarms.map(a => `<div class="p-2 rounded bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-900 flex justify-between"><span>⚠ ${a}</span><span class="mono text-[10px] text-rose-600">ACTIVE</span></div>`).join('');
  }
  const h = document.getElementById('alm-trip-hist');
  if (h) {
    h.innerHTML = sim.tripHistory.length === 0
      ? '<div class="text-xs text-slate-500">No shutdowns recorded in this session.</div>'
      : sim.tripHistory.map(t => `<div class="flex justify-between py-1 border-b border-slate-100 text-xs"><span class="mono">${t.time}</span><span class="font-bold text-rose-700">${t.reason}</span><span class="mono">${t.speed} rpm · ${t.mw} MW</span></div>`).join('');
  }
}

function drawTrendsChart() {
  const c = document.getElementById('canvas-trends');
  if (!c) return;
  const ctx = c.getContext('2d'), w = c.width, h = c.height;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = 20 + (i / 4) * (h - 50); ctx.beginPath(); ctx.moveTo(45, y); ctx.lineTo(w - 20, y); ctx.stroke();
    ctx.fillStyle = '#64748b'; ctx.font = '10px JetBrains Mono'; ctx.fillText((100 - i * 25) + '%', 8, y + 4);
  }
  for (let i = 0; i <= 6; i++) {
    const x = 45 + (i / 6) * (w - 65); ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, h - 30); ctx.stroke();
    ctx.fillText((-120 + i * 20) + ' s', x - 12, h - 12);
  }
  TREND_DEFS.forEach(def => {
    if (!trendSignalsEnabled[def.key]) return;
    ctx.strokeStyle = def.color; ctx.lineWidth = 2; ctx.beginPath();
    sim.trends.forEach((pt, idx) => {
      const x = 45 + (idx / (sim.trends.length - 1)) * (w - 65);
      const norm = Math.max(0, Math.min(1, (pt[def.key] - def.range[0]) / (def.range[1] - def.range[0])));
      const y = (h - 30) - norm * (h - 50);
      if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  });

  // Update signal list values
  const sigBox = document.getElementById('trends-signal-list');
  if (sigBox) {
    const latest = sim.trends[sim.trends.length - 1];
    sigBox.innerHTML = TREND_DEFS.map(d => `
      <label class="flex items-center justify-between py-1 border-b border-slate-100 text-[11px] cursor-pointer">
        <span class="flex items-center gap-1.5">
          <input type="checkbox" ${trendSignalsEnabled[d.key] ? 'checked' : ''} onchange="trendSignalsEnabled['${d.key}']=this.checked;drawTrendsChart();" />
          <span class="w-2 h-2 rounded-full" style="background:${d.color}"></span>
          <span class="font-medium text-slate-700">${d.label}</span>
        </span>
        <span class="mono font-bold text-slate-900">${latest[d.key].toFixed(d.key === 'speed' ? 0 : 2)}</span>
      </label>
    `).join('');
  }
}

function setTrendPreset(keys) {
  TREND_DEFS.forEach(d => trendSignalsEnabled[d.key] = keys.includes(d.key));
  drawTrendsChart();
}

function exportTrendsCSV() {
  const cols = ['t', ...TREND_DEFS.map(d => d.key)];
  const lines = [cols.join(','), ...sim.trends.map(r => cols.map(k => r[k]).join(','))];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'STG-101-Trends.csv'; a.click();
}

function openDCSFaceplate(tag) {
  const fp = document.getElementById('dcs-faceplate');
  if (!fp) return;
  fp.classList.remove('hidden');
  setText('fp-tag', tag);
  const body = document.getElementById('fp-body');
  if (tag === '52-U') {
    setText('fp-sub', 'Utility circuit breaker');
    body.innerHTML = `
      <div class="space-y-1 text-[11px]">
        <div class="flex justify-between"><span>52-G</span><strong class="mono">${sim.b52G ? 'CLOSED' : 'OPEN'}</strong></div>
        <div class="flex justify-between"><span>52-U</span><strong class="mono">${sim.b52U ? 'CLOSED' : 'OPEN'}</strong></div>
        <div class="flex justify-between"><span>Bus voltage</span><strong class="mono">11.00 kV</strong></div>
        <div class="flex justify-between"><span>Frequency</span><strong class="mono">${sim.gridFreq.toFixed(2)} Hz</strong></div>
        <div class="flex justify-between"><span>Sync check</span><strong class="mono">${sim.b52U ? 'PARALLEL' : 'IN LIMITS'}</strong></div>
      </div>
      <div class="grid grid-cols-2 gap-1.5 mt-2">
        <button onclick="if(!sim.b52U)toggleBreaker('52U');openDCSFaceplate('52-U')" class="py-1 rounded bg-[#0f2942] text-white text-[11px] font-bold">Close 52-U</button>
        <button onclick="if(sim.b52U)toggleBreaker('52U');openDCSFaceplate('52-U')" class="py-1 rounded bg-white border border-slate-300 text-slate-800 text-[11px] font-bold">Open 52-U</button>
      </div>`;
  } else {
    setText('fp-sub', 'Plant electrical bus');
    body.innerHTML = `
      <div class="space-y-1 text-[11px]">
        <div class="flex justify-between"><span>Plant load (MW)</span><strong class="mono">${sim.plantDemand.toFixed(1)}</strong></div>
        <input type="range" min="10" max="28" step="0.5" value="${sim.plantDemand}" oninput="setPlantDemand(this.value)" class="w-full"/>
      </div>
      <div class="grid grid-cols-2 gap-1.5 mt-2">
        <button onclick="openView('gridsync')" class="py-1 rounded bg-slate-100 text-slate-800 text-[11px] font-semibold">Synchroscope</button>
        <button onclick="openView('trends')" class="py-1 rounded bg-slate-100 text-slate-800 text-[11px] font-semibold">Trends</button>
      </div>`;
  }
}

function savePIDSVG() {
  const svg = document.getElementById('pid-svg');
  if (!svg) return;
  const blob = new Blob([svg.outerHTML], { type: 'image/svg+xml' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'STG-101-Live-PID.svg'; a.click();
}
