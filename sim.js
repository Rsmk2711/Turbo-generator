// =========================================================================
// PCA-PROCESS BV — STG-101 STEAM TURBINE SIMULATOR PHYSICS ENGINE
// =========================================================================

const sim = {
  paused: false,
  simSpeed: 1.0,
  slowVisual: false,
  visualRpm: 30.0,
  elapsedSec: 100.0,
  activeView: '3d',
  dcsOpen: false,
  presentMode: false,

  // Breakers & modes
  b52G: true,
  b52U: true,
  dispatchMode: 'GRID', // 'GRID' | 'LOCAL'
  avrMode: 'AVR',       // 'AVR' | 'VAR' | 'COSPHI' | 'MANUAL'
  extMode: 'FLOW',      // 'FLOW' | 'PRESS'
  autoSync: false,
  tripped: false,
  firstOut: 'None',
  alarms: [],
  tripHistory: [],
  faults: {
    speedA: false, speedB: false, speedC: false,
    kernelA: false, kernelB: false, kernelC: false,
    remoteLoss: false, oilLoss: false, vacLoss: false,
    highVib: false, vhpDip: false, hpStuck: false, lpStuck: false
  },

  // Mechanical & Steam state
  speed: 3000.0,
  speedTarget: 3000.0,
  peakSpeed: 3000.0,
  vhpPress: 110.0,
  vhpTemp: 510.0,
  hv101Open: true,
  turningGear: false,
  oilPumpOn: true,
  vacPumpOn: true,

  loadDemand: 28.421,
  plantDemand: 24.0,
  activePower: 28.421,
  shaftPower: 29.30,
  hpWork: 20.20,
  lpWork: 9.10,

  avrVoltageRef: 11.1467,
  varSetpoint: 4.00,
  pfSetpoint: 0.990,
  reactivePower: 4.00,
  apparentPower: 28.70,
  pf: 0.990,
  phiDeg: 8.01,
  termVolt: 11.000,
  fieldCurr: 101.33,
  lineCurrent: 1506,
  gridFreq: 50.00,

  extDemand: 75.0,
  nominalProcDemand: 75.0,
  extFlow: 75.0,
  headerPress: 6.18,
  inletSteam: 145.3,
  lpExhaust: 70.3,
  condPress: 9.0,
  lubeOil: 3.20,
  vibration: 2.2,

  ttv: 100.0,
  ttvTarget: 100.0,
  hpValve: 98.0,
  lpValve: 65.1,
  synchAngle: 0.0,
  slipHz: 0.0,

  // Start-up sequence
  startMode: 'Automatic',
  critDwell: 0.0,

  // Rolling 120s Trend History (1Hz samples)
  trends: [],
  trendAccum: 0,
  mapTrail: []
};

function initTrendHistory() {
  sim.trends = [];
  for (let i = -120; i <= 0; i++) {
    sim.trends.push({
      t: i,
      speed: 3000,
      power: 28.42,
      header: 6.18,
      ext: 75.0,
      hpv: 98.0,
      lpv: 65.1,
      inlet: 145.3,
      lp: 70.3,
      varQ: 4.0,
      freq: 50.0,
      volt: 11.0,
      oil: 3.20,
      cond: 9.0,
      ttv: 100.0,
      angle: 0.0,
      gridImp: -4.42,
      dispatch: 28.42,
      plantLoad: 24.0,
      apparent: 28.70,
      pf: 0.99
    });
  }
}

function setSimSpeed(v) {
  sim.simSpeed = parseFloat(v);
  const el = document.getElementById('hdr-speed-sel');
  if (el) el.value = String(sim.simSpeed);
}

function toggleSlowVisual() {
  sim.slowVisual = !sim.slowVisual;
  const btn = document.getElementById('btn-slow');
  if (btn) btn.classList.toggle('slow-active', sim.slowVisual);
}

function setVisualRpm(v) {
  sim.visualRpm = parseFloat(v);
  const lbl = document.getElementById('hdr-vrpm-val');
  if (lbl) lbl.textContent = sim.visualRpm.toFixed(2);
}

function togglePause() {
  sim.paused = !sim.paused;
  const b = document.getElementById('btn-pause');
  if (b) {
    b.textContent = sim.paused ? 'Resume' : 'Pause';
    b.classList.toggle('bg-amber-500', sim.paused);
    b.classList.toggle('bg-[#0066cc]', !sim.paused);
  }
}

function resetSim() { applyPreset('normal'); }

function applyPreset(p) {
  sim.tripped = false;
  sim.firstOut = 'None';
  sim.alarms = [];
  Object.keys(sim.faults).forEach(k => sim.faults[k] = false);
  sim.vhpPress = 110.0;
  sim.hv101Open = true;
  sim.oilPumpOn = true;
  sim.vacPumpOn = true;
  sim.turningGear = false;
  sim.lubeOil = 3.20;
  sim.condPress = 9.0;
  sim.vibration = 2.2;
  sim.critDwell = 0;

  if (p === 'normal') {
    sim.b52G = true; sim.b52U = true; sim.ttv = 100; sim.ttvTarget = 100;
    sim.speed = 3000; sim.speedTarget = 3000;
    sim.loadDemand = 28.421; sim.activePower = 28.421; sim.plantDemand = 24.0;
    sim.varSetpoint = 4.00; sim.extDemand = 75.0; sim.nominalProcDemand = 75.0;
  } else if (p === 'high_ext') {
    sim.b52G = true; sim.b52U = true; sim.ttv = 100; sim.ttvTarget = 100;
    sim.speed = 3000; sim.speedTarget = 3000;
    sim.loadDemand = 26.0; sim.varSetpoint = 4.0; sim.extDemand = 85.0; sim.nominalProcDemand = 85.0;
  } else if (p === 'island') {
    sim.b52G = true; sim.b52U = false; sim.ttv = 100; sim.ttvTarget = 100;
    sim.speed = 3000; sim.speedTarget = 3000;
    sim.plantDemand = 15.0; sim.loadDemand = 15.0; sim.activePower = 15.0; sim.extDemand = 75.0;
    addAlarm('52-U Utility tie open · Island');
  } else if (p === 'low_load') {
    sim.b52G = true; sim.b52U = true; sim.ttv = 100; sim.ttvTarget = 100;
    sim.speed = 3000; sim.speedTarget = 3000;
    sim.loadDemand = 12.0; sim.varSetpoint = 2.0; sim.extDemand = 35.0; sim.nominalProcDemand = 35.0;
  } else if (p === 'standstill') {
    sim.b52G = false; sim.b52U = true; sim.ttv = 0; sim.ttvTarget = 0;
    sim.speed = 0; sim.speedTarget = 0; sim.activePower = 0; sim.reactivePower = 0;
    sim.extDemand = 0; sim.extFlow = 0; sim.inletSteam = 0; sim.lpExhaust = 0;
  } else if (p === 'esd_trip') {
    triggerESD('Manual ESD Trip');
  }

  syncControlInputs();
  updateAllUI();
}

function syncControlInputs() {
  const map = {
    'sl-load': sim.loadDemand,
    'inp-load': sim.loadDemand.toFixed(3),
    'sl-ext': sim.extDemand,
    'inp-ext': sim.extDemand.toFixed(0),
    'sl-nom-ext': sim.nominalProcDemand,
    'inp-nom-ext': sim.nominalProcDemand.toFixed(0)
  };
  Object.entries(map).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val;
  });
}

function setLoadDemand(v) {
  const num = Math.max(0, Math.min(30, parseFloat(v) || 0));
  if (!sim.b52U) sim.plantDemand = Math.max(5, Math.min(28, num));
  else sim.loadDemand = num;
  syncControlInputs();
}
function setPlantDemand(v) {
  sim.plantDemand = Math.max(5, Math.min(28, parseFloat(v) || 15));
}
function setVarSetpoint(v) {
  sim.avrMode = 'VAR';
  sim.varSetpoint = Math.max(-10, Math.min(12, parseFloat(v) || 0));
}
function setAvrVoltage(v) {
  sim.avrMode = 'AVR';
  sim.avrVoltageRef = Math.max(10.0, Math.min(12.0, parseFloat(v) || 11.0));
  sim.varSetpoint = (sim.avrVoltageRef - 11.0) * 27.2;
}
function setExtDemand(v) {
  sim.extDemand = Math.max(0, Math.min(90, parseFloat(v) || 0));
  sim.nominalProcDemand = sim.extDemand;
  syncControlInputs();
}
function setExtMode(m) {
  sim.extMode = m;
  const bf = document.getElementById('btn-ext-flow');
  const bp = document.getElementById('btn-ext-press');
  if (bf) bf.className = m === 'FLOW' ? 'px-2.5 py-1 rounded text-[11px] font-semibold bg-[#0066cc] text-white' : 'px-2.5 py-1 rounded text-[11px] font-semibold bg-slate-100 text-slate-700';
  if (bp) bp.className = m === 'PRESS' ? 'px-2.5 py-1 rounded text-[11px] font-semibold bg-[#0066cc] text-white' : 'px-2.5 py-1 rounded text-[11px] font-semibold bg-slate-100 text-slate-700';
}
function setDispatchMode(m) {
  sim.dispatchMode = m;
}
function nudgeSpeed(d) {
  sim.speedTarget = Math.max(0, Math.min(3600, sim.speedTarget + d));
}

function addAlarm(msg) {
  if (!sim.alarms.includes(msg)) sim.alarms.unshift(msg);
}

function triggerESD(reason) {
  if (!sim.tripped) {
    sim.tripHistory.unshift({
      time: formatClock(sim.elapsedSec),
      reason,
      speed: Math.round(sim.speed),
      mw: sim.activePower.toFixed(2)
    });
  }
  sim.tripped = true;
  sim.firstOut = reason;
  sim.ttv = 0;
  sim.ttvTarget = 0;
  sim.b52G = false;
  addAlarm('ESD Trip: ' + reason);
  updateAllUI();
}

function resetESD() {
  if (sim.speed > 100 && !sim.faults.oilLoss && !sim.faults.vacLoss) {
    // Allow reset for training simulator convenience, or clear latched trip
  }
  sim.tripped = false;
  sim.firstOut = 'None';
  sim.alarms = sim.alarms.filter(a => !a.toLowerCase().includes('esd') && !a.toLowerCase().includes('trip'));
  updateAllUI();
}

function restartUnit() { applyPreset('normal'); }

function toggleBreaker(b) {
  if (b === '52G') {
    if (sim.tripped && !sim.b52G) return;
    sim.b52G = !sim.b52G;
    if (!sim.b52G) {
      addAlarm('52-G Generator breaker opened');
      if (sim.activePower > 5) sim.speed = Math.min(3260, sim.speed + 110);
    } else {
      sim.alarms = sim.alarms.filter(a => !a.includes('52-G'));
    }
  } else if (b === '52U') {
    sim.b52U = !sim.b52U;
    if (!sim.b52U) {
      addAlarm('52-U Utility tie open · Island');
    } else {
      sim.alarms = sim.alarms.filter(a => !a.includes('52-U') && !a.includes('Island'));
    }
  }
  updateAllUI();
}

function scenarioOpenGridTie() { if (sim.b52U) toggleBreaker('52U'); }
function scenarioRejectLoad() { if (sim.b52G) toggleBreaker('52G'); }
function scenarioExtBump() {
  sim.extDemand = Math.min(90, sim.extDemand + 18);
  syncControlInputs();
  updateAllUI();
}

function injectFault(f) {
  if (f === 'VHP pressure dip') { sim.faults.vhpDip = true; sim.vhpPress = 86.0; addAlarm('VHP pressure dip (86 barg)'); }
  else if (f === 'Remote signal loss') { sim.faults.remoteLoss = true; addAlarm('Remote 4-20mA signal loss'); }
  else if (f === 'Oil pressure loss') { sim.faults.oilLoss = true; sim.lubeOil = 1.4; triggerESD('Hydraulic oil < 1.8 barg'); }
  else if (f === 'Vacuum loss') { sim.faults.vacLoss = true; sim.condPress = 32.0; triggerESD('Condenser pressure >= 28 kPa'); }
  else if (f === 'High vibration') { sim.faults.highVib = true; sim.vibration = 12.4; triggerESD('Bearing vibration >= 11 mm/s'); }
  else if (f === 'HP valve stuck') { sim.faults.hpStuck = true; addAlarm('GV-101 HP valve stuck'); }
  else if (f === 'LP valve stuck') { sim.faults.lpStuck = true; addAlarm('ECV-102 LP valve stuck'); }
  else if (f === 'Overspeed trip') { sim.speed = 3315; triggerESD('5009 overspeed >= 3300 rpm'); }
  else addAlarm(f);
  updateAllUI();
}

function toggleFaultBit(key, label) {
  sim.faults[key] = !sim.faults[key];
  if (sim.faults[key]) addAlarm(label + ' fault');
  else sim.alarms = sim.alarms.filter(a => !a.includes(label));
  // 2oo3 Voting Check
  const badPickups = [sim.faults.speedA, sim.faults.speedB, sim.faults.speedC].filter(Boolean).length;
  const badKernels = [sim.faults.kernelA, sim.faults.kernelB, sim.faults.kernelC].filter(Boolean).length;
  if (badPickups >= 2) triggerESD('Speed pickups < 2 of 3 valid');
  if (badKernels >= 2) triggerESD('TMR kernels < 2 of 3 healthy');
  updateAllUI();
}

function clearFaults() {
  Object.keys(sim.faults).forEach(k => sim.faults[k] = false);
  sim.vhpPress = 110.0;
  sim.lubeOil = 3.20;
  sim.condPress = 9.0;
  sim.vibration = 2.2;
  sim.alarms = [];
  if (sim.tripped) resetESD();
  if (!sim.b52U) addAlarm('52-U Utility tie open · Island');
  updateAllUI();
}

function formatClock(sec) {
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function physicsTick() {
  if (sim.paused) return;
  const dt = 0.1 * sim.simSpeed;
  sim.elapsedSec += dt;

  // 1. TTV & Trip state
  if (sim.tripped) {
    sim.ttv = Math.max(0, sim.ttv - 45 * dt);
    sim.speed = Math.max(0, sim.speed - 55 * dt);
    sim.activePower = Math.max(0, sim.activePower - 18 * dt);
    sim.shaftPower = Math.max(0, sim.shaftPower - 18 * dt);
    sim.reactivePower *= Math.max(0, 1 - 1.5 * dt);
    if (!sim.faults.hpStuck) sim.hpValve = Math.max(0, sim.hpValve - 40 * dt);
    if (!sim.faults.lpStuck) sim.lpValve = Math.max(0, sim.lpValve - 40 * dt);
    sim.inletSteam = Math.max(0, sim.inletSteam - 80 * dt);
    sim.extFlow = Math.max(0, sim.extFlow - 50 * dt);
    sim.lpExhaust = Math.max(0, sim.lpExhaust - 50 * dt);
  } else {
    sim.ttv += (sim.ttvTarget - sim.ttv) * Math.min(1, 0.25 * dt * 10);
    const ttvFrac = sim.ttv / 100.0;

    // Speed Dynamics
    if (sim.b52G && sim.b52U) {
      sim.speed += (3000.0 - sim.speed) * Math.min(1, 0.28 * dt * 10);
      sim.synchAngle = 0;
      sim.slipHz = 0;
    } else if (sim.b52G && !sim.b52U) {
      // Island mode
      sim.speed += (sim.speedTarget - sim.speed) * Math.min(1, 0.14 * dt * 10);
      sim.synchAngle = (sim.synchAngle + (sim.speed - 3000) * 0.12 * dt) % 360;
      sim.slipHz = (sim.speed - 3000) / 60;
    } else {
      // No-load / coast / start-up
      const tgtSpd = ttvFrac > 0.1 && sim.hv101Open ? sim.speedTarget : 0;
      sim.speed += (tgtSpd - sim.speed) * Math.min(1, 0.08 * dt * 10);
      sim.synchAngle = (sim.synchAngle + 18 * dt) % 360;
      sim.slipHz = (sim.speed - 3000) / 60;
    }

    if (sim.speed > sim.peakSpeed) sim.peakSpeed = sim.speed;
    if (sim.speed >= 3300) triggerESD('5009 overspeed >= 3300 rpm');
    if (sim.speed >= 1450 && sim.speed <= 1800) {
      sim.critDwell += dt;
      if (sim.critDwell > 8.0) triggerESD('Critical speed dwell > 8s');
    } else {
      sim.critDwell = 0;
    }

    // Auto-sync helper
    if (sim.autoSync && !sim.b52G && Math.abs(sim.speed - 3000) < 5 && Math.abs(sim.synchAngle) < 8) {
      sim.b52G = true;
      sim.autoSync = false;
    }

    // Power & Load Target
    let tgtP = 0;
    if (sim.b52G && ttvFrac > 0.5) {
      const maxP = (sim.vhpPress / 110.0) * 30.0;
      if (sim.b52U) tgtP = Math.min(maxP, sim.loadDemand);
      else tgtP = Math.min(maxP, sim.plantDemand);
    }
    sim.activePower += (tgtP - sim.activePower) * Math.min(1, 0.14 * dt * 10);
    sim.shaftPower = sim.activePower > 0.05 ? sim.activePower / 0.97 : 0;

    // Extraction & Header Pressure
    const tgtExt = (sim.speed > 2600 && ttvFrac > 0.5) ? sim.extDemand : 0;
    sim.extFlow += (tgtExt - sim.extFlow) * Math.min(1, 0.15 * dt * 10);
    const hdrDiff = (sim.extFlow - sim.nominalProcDemand) * 0.03;
    sim.headerPress = Math.max(4.5, Math.min(7.5, 6.18 + hdrDiff));

    // Willans Line Steam Balance (anchored to 28.42 MW + 75 t/h = 145.3 t/h)
    const speedLoadPct = Math.max(0, Math.min(100, (sim.shaftPower / 29.30) * 100));
    const extPct = (sim.extFlow / 75.0) * 100;
    if (sim.speed > 100 && ttvFrac > 0.2) {
      const calcInlet = (18.0 + 3.057 * sim.shaftPower + 0.503 * sim.extFlow) * ttvFrac;
      sim.inletSteam = Math.max(8, calcInlet);
      sim.lpExhaust = Math.max(5, sim.inletSteam - sim.extFlow);
    } else {
      sim.inletSteam = 0;
      sim.lpExhaust = 0;
    }

    // HP & LP stage power split
    sim.hpWork = sim.shaftPower * (0.62 + 0.07 * (sim.extFlow / 75.0));
    sim.lpWork = Math.max(0, sim.shaftPower - sim.hpWork);

    // Reference Valve Equations: HP ≈ 0.7144*S + 0.2684*P, LP ≈ 1.1178*S - 0.4624*P
    if (!sim.faults.hpStuck) {
      const tgtHp = sim.speed > 100 ? Math.min(100, Math.max(0, (0.7144 * speedLoadPct + 0.2684 * extPct) * (110 / sim.vhpPress))) : 0;
      sim.hpValve += (tgtHp - sim.hpValve) * Math.min(1, 0.2 * dt * 10);
    }
    if (!sim.faults.lpStuck) {
      const tgtLp = sim.speed > 100 ? Math.min(100, Math.max(0, 1.1178 * speedLoadPct - 0.4624 * extPct)) : 0;
      sim.lpValve += (tgtLp - sim.lpValve) * Math.min(1, 0.2 * dt * 10);
    }

    // Reactive Power & Electricals
    let tgtQ = 0;
    if (sim.b52G) {
      if (sim.avrMode === 'COSPHI') {
        const ang = Math.acos(Math.max(0.8, Math.min(1.0, Math.abs(sim.pfSetpoint))));
        tgtQ = Math.max(-10, Math.min(12, sim.activePower * Math.tan(ang) * (sim.pfSetpoint >= 0 ? 1 : -1)));
      } else if (!sim.b52U) {
        tgtQ = sim.activePower * 0.20; // Island load PF ~ 0.98
      } else {
        tgtQ = sim.varSetpoint;
      }
    }
    sim.reactivePower += (tgtQ - sim.reactivePower) * Math.min(1, 0.16 * dt * 10);
  }

  // Derived Electricals
  sim.apparentPower = Math.hypot(sim.activePower, sim.reactivePower);
  sim.pf = sim.apparentPower > 0.1 ? Math.min(1.0, Math.abs(sim.activePower) / sim.apparentPower) : 1.0;
  sim.phiDeg = (Math.atan2(sim.reactivePower, Math.max(0.01, sim.activePower)) * 180) / Math.PI;
  sim.lineCurrent = Math.round((sim.apparentPower * 1000) / (Math.sqrt(3) * sim.termVolt));
  sim.fieldCurr = 100 + sim.reactivePower * 0.33 + (sim.activePower / 30) * 0.01;
  sim.gridFreq = (sim.speed / 3000) * 50.0;
  if (!sim.faults.vacLoss) sim.condPress = sim.vacPumpOn ? 5.2 + (sim.lpExhaust / 70.3) * 3.8 : 42.0;
  if (!sim.faults.oilLoss) sim.lubeOil = sim.oilPumpOn ? 3.20 : 0.0;

  // Record 1 Hz Trend & Map Trail
  sim.trendAccum += dt;
  if (sim.trendAccum >= 1.0) {
    sim.trendAccum -= 1.0;
    sim.trends.shift();
    sim.trends.push({
      t: Math.round(sim.elapsedSec),
      speed: sim.speed,
      power: sim.activePower,
      header: sim.headerPress,
      ext: sim.extFlow,
      hpv: sim.hpValve,
      lpv: sim.lpValve,
      inlet: sim.inletSteam,
      lp: sim.lpExhaust,
      varQ: sim.reactivePower,
      freq: sim.gridFreq,
      volt: sim.termVolt,
      oil: sim.lubeOil,
      cond: sim.condPress,
      ttv: sim.ttv,
      angle: sim.synchAngle,
      gridImp: sim.plantDemand - sim.activePower,
      dispatch: sim.loadDemand,
      plantLoad: sim.plantDemand,
      apparent: sim.apparentPower,
      pf: sim.pf
    });
    sim.mapTrail.push({ p: sim.shaftPower, m: sim.inletSteam, s: (sim.shaftPower / 29.3) * 100, hp: sim.hpValve });
    if (sim.mapTrail.length > 60) sim.mapTrail.shift();
  }

  updateAllUI();
}

initTrendHistory();
