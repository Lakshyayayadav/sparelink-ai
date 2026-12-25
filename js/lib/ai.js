/* SpareLink AI — requirement extraction + inventory matching.
   Deterministic on-device engine (no external LLM/API keys required).
   Everything it returns is explainable: every score carries its reasons. */
window.SL = window.SL || {};
(function () {
  const STOP = new Set(('need needed needs want wants urgently urgent asap please a an the for of to in at on our my we i '
    + 'is are was were with without and or if any some this that has have having find search get buy purchase '
    + 'part parts spare spares item items stock available availability near nearby close closest today tomorrow '
    + 'immediately right now machine line plant factory works stopped down broken failure seized not working '
    + 'good quality original genuine brand new size specification specifications spec specs requirement quantity '
    + 'qty pcs pieces nos units please help require required from supplier suppliers shop store price cheapest '
    + 'cheap budget rs inr rupee rupees maximum min max within hours hour day days week weeks').split(' '));

  const CAT_WORDS = [
    ['Bearings', ['bearing', 'bearings', 'ball bearing', 'roller bearing', '6205', '6305', '6204', '6206', 'taper', 'spherical']],
    ['Belts', ['belt', 'belts', 'v-belt', 'vbelt', 'timing belt', 'spz', 'b-section', 'a-section']],
    ['Motors', ['motor', 'motors', 'induction motor', 'hp motor', 'kw motor', 'rewound', 'rewinding']],
    ['Gearboxes', ['gearbox', 'gearboxes', 'reducer', 'worm gear', 'planetary']],
    ['Pumps', ['pump', 'pumps', 'monoblock', 'submersible', 'impeller', 'slurry']],
    ['Seals & Gaskets', ['seal', 'seals', 'gasket', 'gaskets', 'o-ring', 'o ring', 'oring', 'oil seal', 'mechanical seal']],
    ['Electrical', ['contactor', 'vfd', 'drive', 'inverter', 'plc', 'mpcb', 'mccb', 'breaker', 'starter', 'electrical']],
    ['Sensors', ['sensor', 'sensors', 'proximity', 'photoelectric', 'encoder', 'switch']],
    ['Hydraulics', ['hydraulic', 'hose', 'valve', 'cylinder', 'solenoid', 'pneumatic', 'gauge', 'cylinder seal']],
    ['Power Transmission', ['chain', 'sprocket', 'bush', 'coupling', 'pulley', 'taper lock']],
    ['Filters', ['filter', 'filters', 'element', 'micron']],
    ['Material Handling', ['conveyor', 'idler', 'roller', 'belt conveyor', 'conveyor belt']],
    ['Lubricants', ['grease', 'lubricant', 'oil', 'ep grease']],
    ['Fasteners', ['bolt', 'nuts', 'fastener', 'screw', 'stud']]
  ];

  // words that describe a category rather than a specific part — excluded from keyword coverage
  const CAT_TOKENS = new Set();
  CAT_WORDS.forEach((p) => p[1].forEach((w) => w.split(/[\s-]+/).forEach((t) => { if (t.length > 2) CAT_TOKENS.add(t); })));

  const URGENCY = [
    ['critical', ['line stopped', 'line is stopped', 'line has stopped', 'line down', 'line is down', 'shutdown', 'breakdown', 'seized', 'production stopped', 'immediately', 'right now', 'today itself', 'emergency', 'critical', 'shut down']],
    ['urgent', ['urgent', 'urgently', 'asap', 'today', 'within 24', 'tomorrow morning', 'quickly', 'fast', 'priority']]
  ];

  function norm(s) { return String(s == null ? '' : s).toLowerCase(); }
  function esc(s) { return window.SL.ui.esc(s); }
  function alnum(s) { return norm(s).replace(/[^a-z0-9]/g, ''); }
  function ui0(n) { return new Intl.NumberFormat('en-IN').format(Number(n) || 0); }
  function tokens(s) {
    return norm(s).replace(/[^a-z0-9\-\.\s]/g, ' ').split(/\s+/).filter(Boolean);
  }
  function nf(n) { return new Intl.NumberFormat('en-IN').format(Math.round(n || 0)); }
  function money(n) { return '₹' + nf(n); }

  function haversine(a, b) {
    if (!a || !b || a.lat == null || b.lat == null) return null;
    const R = 6371;
    const dLat = (b.lat - a.lat) * Math.PI / 180;
    const dLng = (b.lng - a.lng) * Math.PI / 180;
    const la1 = a.lat * Math.PI / 180, la2 = b.lat * Math.PI / 180;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
    return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10;
  }

  function dimsOf(text) {
    const out = {};
    labelledSizes(text).forEach(function (s) {
      if ((s.label === 'bore' || s.label === 'od') && !out[s.label]) out[s.label] = s.value;
    });
    return out;
  }

  /* every "NN mm" in the text with the word that names it: "bore 25 mm" or "25 mm bore".
     A size between two labels ("25 mm bore 52 mm OD") follows the style of the first size. */
  const SIZE_WORDS = [
    ['bore', 'bore|shaft|id|i\\.d\\.?|inner|inside'],
    ['od', 'od|o\\.d\\.?|outer|outside'],
    ['other', 'w|width|wide|t|thick|thickness|length|long|height|depth|face']
  ];
  const SIZE_ALT = SIZE_WORDS.map((p) => p[1]).join('|');
  const LABEL_BEFORE = new RegExp('(?:^|[^a-z0-9.])(' + SIZE_ALT + ')(?:\\s+(?:dia|diameter|size))?\\s*(?:is|of|[:=-])?\\s*$', 'i');
  const LABEL_AFTER = new RegExp('^\\s*(?:in\\s+)?(' + SIZE_ALT + ')(?![a-z0-9])', 'i');
  function labelName(word) {
    const hit = SIZE_WORDS.find((p) => new RegExp('^(?:' + p[1] + ')$', 'i').test(word));
    return hit ? hit[0] : '';
  }
  function labelledSizes(text) {
    const t = String(text || '');
    const found = Array.from(t.matchAll(/(?<![\d.])(\d+(?:\.\d+)?)\s*mm\b/gi)).map(function (m) {
      const before = LABEL_BEFORE.exec(t.slice(0, m.index));
      const after = LABEL_AFTER.exec(t.slice(m.index + m[0].length));
      return { value: parseFloat(m[1]), before: before ? labelName(before[1]) : '', after: after ? labelName(after[1]) : '', chained: /\d\s*(?:mm)?\s*[x×*]\s*$/i.test(t.slice(0, m.index)) };
    });
    const labelFirst = !!(found.length && found[0].before);
    return found.map((s) => ({ value: s.value, chained: s.chained, label: labelFirst ? s.before || s.after : s.after || s.before }));
  }

  /* ---------------- which part is being asked for ---------------- */
  // Last category word in a phrase: "conveyor gearbox bearing" is a bearing,
  // "oil seal" is a seal. On a tie the longer, more specific term wins.
  // "sealed", "coil" and "those" only contain a category word (seal, oil, hose), so blank them.
  function lastCategory(text) {
    const phrase = text.replace(/\b(?:(?:un)?sealed|[a-z]+oil[a-z]*|those|whose)\b/g, (m) => ' '.repeat(m.length));
    let cat = '', end = -1, len = 0;
    CAT_WORDS.forEach(function (pair) {
      pair[1].forEach(function (w) {
        const at = phrase.lastIndexOf(w);
        if (at < 0) return;
        const e = at + w.length;
        if (e > end || (e === end && w.length > len)) { cat = pair[0]; end = e; len = w.length; }
      });
    });
    return cat;
  }

  // The part normally comes before where it is used ("bearing for conveyor gearbox"),
  // so take the first phrase that names a category. Text after "need" is tried first.
  function detectCategory(lower) {
    const need = /\b(?:needs?|requires?|want|looking for)\b(?!\s*[.,;:!]|\s+(?:for|in|on|at|it|by|today)\b)(.*)/.exec(lower.replace(/\s+/g, ' '));
    const texts = need ? [need[1], lower] : [lower];
    for (const text of texts) {
      const phrases = text.split(/[.,;:!?](?=\s|$)|\s[—–-]\s|\n|\b(?:for|in|on|at|from|with|inside)\b/);
      for (const phrase of phrases) {
        const cat = lastCategory(phrase);
        if (cat) return cat;
      }
    }
    return '';
  }

  /* ---------------- how many are needed ---------------- */
  // "need 5 HP motor", "for 25 mm shaft" and "need 6205 bearing" contain a rating,
  // a size and a part code, not a quantity.
  function quantityOf(lower, category) {
    const isCode = (n) => category === 'Bearings' && /^[2-7]\d{3}$/.test(n);
    const patterns = [
      /\b(?:qty|quantity)(?:\s+of)?[\s:=-]*(\d{1,4})\b/g,
      /(?<![\d.])\b(\d{1,4})\s*(?:pcs|pieces|nos|numbers|units|qty|quantity|no\.?s)\b/g,
      /\b(?:needs?|requires?|want|for)\s+(\d{1,4})\b(?!\s*(?:\.\d|[x×*\/]\s*\d|-|%|"|(?:hp|kw|mm|cm|inch|inches|rpm|volts?|v|amps?|a(?!-)|bar|hz|phase|pole|microns?|cc|ton|hours?|hrs?|days?|weeks?)\b))/g
    ];
    for (const re of patterns) {
      for (const m of lower.matchAll(re)) if (!isCode(m[1])) return Math.max(1, parseInt(m[1], 10));
    }
    return 1;
  }

  /* ---------------- requirement extraction ---------------- */
  function parse(text, hint) {
    const raw = String(text || '');
    const lower = norm(raw);
    const req = {
      raw: raw,
      category: '',
      brand: '',
      models: [],
      dims: {},
      quantity: 1,
      unit: 'pcs',
      priority: 'standard',
      keywords: [],
      area: '',
      condition: '',
      confidence: 0.5,
      notes: [],
      source: hint && hint.source ? hint.source : 'text'
    };

    // category
    req.category = detectCategory(lower);

    // brand
    const brands = (window.SL_SEED && window.SL_SEED.BRANDS) || [];
    brands.forEach(function (b) {
      if (new RegExp('\\b' + b.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(lower)) {
        if (!req.brand) req.brand = b;
      }
    });

    // model numbers: alphanumeric part codes
    const modelCands = [];
    // "6205 2RS" is one code; on its own, 2RS is a seal type shared by every size
    const coded = raw.replace(/\b([2-7]\d{3,4})\s+(2rs[a-z0-9]*|zz|2z|ek)\b/gi, '$1-$2');
    tokens(coded).forEach(function (t) {
      const clean = t.replace(/^[.,;:()]+|[.,;:()]+$/g, '');
      if (!clean || clean.length < 3) return;
      if (!/\d/.test(clean)) return;
      if (/^\d{1,4}$/.test(clean)) return; // pure small numbers are usually quantities/dims
      if (STOP.has(clean)) return;
      if (/^\d+(\.\d+)?-?(mm|cm|kg|hp|kw|a|v|vdc|vac|hz|bar|rpm|m|inch|phase|pole|cc|ply|nos|pcs|units?|hrs?|hours?|days?)$/i.test(clean)) return;
      if (/^(2rs[a-z0-9]*|2z)$/i.test(clean)) return;
      modelCands.push(clean);
    });
    // keep full codes first (e.g. 6205-2rs1 before 6205)
    modelCands.sort(function (a, b) { return b.length - a.length; });
    req.models = Array.from(new Set(modelCands.map((m) => m.toUpperCase()))).slice(0, 6);

    // bearing-style size codes such as 6205 without hyphen
    if (!req.models.length) {
      const m = /\b([2-7][0-9]{3})\b(?!\s*(?:rpm|mm|pcs|pieces|nos|units)\b)/.exec(lower);
      if (m) req.models.push(m[1]);
    }

    // dimensions
    req.dims = dimsOf(raw);
    if (!req.dims.bore) {
      // one bare size is taken as the bore; a labelled width/OD or the last number of 25x52x15 is not
      const sizes = labelledSizes(raw);
      if (sizes.length === 1 && !sizes[0].label && !sizes[0].chained && sizes[0].value >= 10 && sizes[0].value < 100) {
        req.dims.bore = sizes[0].value;
        req.bore_guessed = true;
      }
    }

    // motors / drives: power rating and speed
    const pw = powerOf(raw);
    req.power_hp = pw.hp;
    req.power_kw = pw.kw;
    req.rpm = pw.rpm;

    // quantity
    req.quantity = quantityOf(lower, req.category);
    if (hint && hint.quantity) req.quantity = Math.max(1, parseInt(hint.quantity, 10) || 1);
    if (hint && hint.unit) req.unit = hint.unit;

    // priority ("fastener" must not read as "fast")
    const urgencyText = lower.replace(/\bfasten\w*/g, ' ');
    URGENCY.forEach(function (pair) {
      pair[1].forEach(function (w) {
        if (urgencyText.indexOf(w) > -1 && req.priority !== 'critical') req.priority = pair[0];
      });
    });
    if (hint && hint.priority) req.priority = hint.priority;

    // condition preference
    if (/refurb|used|second hand|recondition/.test(lower)) req.condition = 'refurbished';
    else if (/genuine|original|oem|brand new/.test(lower)) req.condition = 'new';

    // area
    const geo = (window.SL_SEED && window.SL_SEED.AREA_GEO) || {};
    Object.keys(geo).forEach(function (a) {
      if (lower.indexOf(norm(a.split(' ')[0])) > -1) req.area = a;
    });

    // leftover important keywords
    req.keywords = Array.from(new Set(tokens(raw).filter(function (t) {
      if (t.length < 3) return false;
      if (STOP.has(t)) return false;
      if (/^\d+$/.test(t)) return false;
      return true;
    }))).slice(0, 12);

    // confidence heuristic
    let c = 0.3;
    if (req.category) c += 0.28;
    if (req.models.length) c += 0.24;
    if (req.dims.bore || req.dims.od) c += 0.1;
    if (req.brand) c += 0.06;
    if (raw.trim().length > 12) c += 0.04;
    req.confidence = Math.min(0.97, Math.round(c * 100) / 100);

    if (hint && hint.models && hint.models.length) req.models = Array.from(new Set(hint.models.concat(req.models)));
    if (hint && hint.category && !req.category) req.category = hint.category;

    return req;
  }

  /* ---------------- matching ---------------- */
  function itemDims(it) {
    const text = (it.specs || '') + ' ' + (it.part_name || '');
    return dimsOf(text);
  }

  function modelFamily(model) {
    // bearing family stem: strip suffix after '-' and trailing seal codes
    const a = alnum(model);
    if (!a) return '';
    const m = /^(\d{4})/.exec(a);
    return m ? m[1] : a;
  }

  /* rubber-sealed (6205-2RS) and metal-shielded (6205-ZZ) bearings are different parts */
  function sealOf(code) {
    const a = alnum(code);
    if (/^\d{4,5}.*(rs|ddu|llu)/.test(a)) return 'rubber-sealed';
    if (/^\d{4,5}.*(zz|2z)/.test(a)) return 'metal-shielded';
    return '';
  }

  /* "1/2 inch" or "2 inch"; blank when absent or part of a mixed number such as 1 1/2 */
  function inchOf(text) {
    const m = /(?:^|[^\d\/.])(\d+\/\d+|\d+(?:\.\d+)?)\s*(?:inch|")/i.exec(text);
    if (!m || /\d\s*$/.test(text.slice(0, m.index + 1))) return '';
    return m[1];
  }

  /* a bare model number names no category, so take it from the listing with that code */
  function categoryOfModel(models, inventory) {
    const live = (inventory || []).filter((i) => (!i.status || i.status === 'active') && alnum(i.model_no));
    for (const m of models) {
      const ma = alnum(m);
      if (ma.length < 3) continue;
      const hit = live.find((i) => alnum(i.model_no) === ma)
        || (ma.length > 3 && live.find((i) => alnum(i.model_no).indexOf(ma) === 0));
      if (hit) return hit.category;
    }
    return '';
  }

  /* power rating (HP) + rpm pulled out of a listing or a requirement */
  function powerOf(text) {
    const t = norm(text);
    const out = { hp: null, kw: null, rpm: null };
    const hp = /([0-9]+(?:\.[0-9]+)?)\s*hp\b/.exec(t);
    const kw = /([0-9]+(?:\.[0-9]+)?)\s*kw\b/.exec(t);
    const rpm = /([0-9]{3,4})\s*rpm/.exec(t);
    if (hp) out.hp = parseFloat(hp[1]);
    if (kw) out.kw = parseFloat(kw[1]);
    if (rpm) out.rpm = parseInt(rpm[1], 10);
    // "3.7 kW" motors are described as 5 HP in the Indian market
    if (!out.hp && out.kw) out.hp = Math.round((out.kw / 0.7457) * 10) / 10;
    if (!out.kw && out.hp) out.kw = Math.round(out.hp * 0.7457 * 10) / 10;
    return out;
  }

  function itemPower(it) {
    return powerOf([it.part_name, it.specs, it.description, it.keywords].join(' '));
  }

  function scoreItem(req, it) {
    const reasons = [];
    const cautions = [];
    let modelExact = false, modelFamilial = false, codeInName = false, catMatch = false, brandMatch = false;

    const hay = norm([it.part_name, it.model_no, it.brand, it.category, it.specs, it.keywords, it.description].join(' '));
    const hayTokens = new Set(tokens(hay));

    // ---- category gate: only same-category stock is ever proposed
    catMatch = !!(req.category && it.category === req.category);
    if (!catMatch) return { gate: false };

    // ---- model / part code
    const itAlnum = alnum(it.model_no);
    const nameTokens = new Set(tokens(it.part_name));
    req.models.forEach(function (m) {
      const ma = alnum(m);
      if (!ma || ma.length < 3) return;
      if (ma === itAlnum || ma === alnum(it.part_name)) modelExact = true;
      else if (itAlnum.indexOf(ma) > -1 || (itAlnum.length > 2 && ma.indexOf(itAlnum) > -1)) modelFamilial = true;
      else if (modelFamily(m) && modelFamily(m) === modelFamily(it.model_no)) modelFamilial = true;
      else if (nameTokens.has(norm(m))) codeInName = true;
    });
    const wantSeal = req.models.map(sealOf).find(Boolean) || '', hasSeal = sealOf(it.model_no);
    const sealDiffers = !modelExact && modelFamilial && !!wantSeal && !!hasSeal && wantSeal !== hasSeal;
    // bearing size code (6205) implied by the model itself
    if (modelExact) reasons.push('Part code <b>' + esc(it.model_no) + '</b> matches the requirement.');
    else if (sealDiffers) {
      reasons.push('Same bearing size (<b>' + esc(it.model_no) + '</b>).');
      cautions.push('This one is ' + hasSeal + ', you asked for ' + wantSeal + '.');
    }
    else if (modelFamilial) reasons.push('Same model family (<b>' + esc(it.model_no) + '</b>) — usually interchangeable fitment.');
    else if (codeInName) reasons.push('The code you gave appears in the listing name.');

    // ---- brand
    if (req.brand && norm(it.brand) === norm(req.brand)) {
      brandMatch = true;
      reasons.push('Requested brand <b>' + esc(it.brand) + '</b>.');
    } else if (req.brand) {
      cautions.push('Brand is ' + it.brand + ', not ' + req.brand + '.');
    }

    // ---- dimensions
    const id = itemDims(it);
    let dimMatched = 0, dimTotal = 0, sizeConflict = false, mismatch = sealDiffers ? 1 : 0;
    ['bore', 'od'].forEach(function (k) {
      if (!req.dims[k]) return;
      dimTotal++;
      if (id[k] && Math.abs(id[k] - req.dims[k]) < 0.51) dimMatched++;
      else if (id[k]) { mismatch++; sizeConflict = true; cautions.push((k === 'bore' ? 'Bore ' : 'OD ') + id[k] + ' mm differs from the ' + req.dims[k] + ' mm requested.'); }
    });
    if (dimTotal && dimMatched === dimTotal) {
      reasons.push('Dimensions confirmed (' + Object.keys(req.dims).filter((k) => req.dims[k]).map(function (k) {
        return (k === 'bore' ? 'bore ' : 'OD ') + req.dims[k] + ' mm';
      }).join(', ') + ').');
    }

    // ---- inch sizes (hoses, gaskets): a 3/4 inch hose does not replace a 1/2 inch one
    const wantInch = inchOf(req.raw || ''), hasInch = inchOf((it.part_name || '') + ' ' + (it.specs || ''));
    if (wantInch && hasInch) {
      if (wantInch === hasInch) reasons.push('Size matches (' + hasInch + ' inch).');
      else { mismatch++; cautions.push('Size is ' + hasInch + ' inch, not ' + wantInch + ' inch.'); }
    }

    // ---- power rating (motors)
    const ip = itemPower(it);
    let powerMatched = 0, powerTotal = 0;
    if (req.power_hp || req.power_kw) {
      powerTotal++;
      const wantHp = req.power_hp || (req.power_kw ? req.power_kw / 0.7457 : null);
      if (ip.hp && wantHp && Math.abs(1 - ip.hp / wantHp) < 0.12) { powerMatched++; reasons.push('Power rating matches (' + ip.hp + ' HP).'); }
      else if (ip.hp) { mismatch++; cautions.push('Rated ' + ip.hp + ' HP, requirement is ' + Math.round(wantHp * 10) / 10 + ' HP.'); }
    }
    ['rpm'].forEach(function (k) {
      if (req[k] && ip[k]) {
        if (Math.abs(1 - ip[k] / req[k]) < 0.05) reasons.push('Speed matches (' + ip[k] + ' rpm).');
        else { mismatch++; cautions.push('Rated ' + ip[k] + ' rpm vs ' + req[k] + ' rpm requested.'); }
      }
    });

    // ---- keyword coverage (category words excluded: they are already gated)
    const kws = req.keywords.filter(function (k) { return !CAT_TOKENS.has(k) && !/^\d/.test(k); });
    let hits = 0;
    kws.forEach(function (k) { if (hayTokens.has(k) || hay.indexOf(k) > -1) hits++; });
    const coverage = kws.length ? hits / kws.length : 0;
    if (hits >= 2) reasons.push('Matched ' + hits + ' of ' + kws.length + ' requirement keywords.');

    // ---- stock & condition (advisory, not a mismatch)
    if (Number(it.qty) >= req.quantity) reasons.push(ui0(it.qty) + ' in stock — covers your ' + req.quantity + ' ' + (req.unit || 'pcs') + '.');
    else cautions.push('Only ' + ui0(it.qty) + ' ' + (it.unit || 'pcs') + ' available — short of ' + req.quantity + '.');
    if (it.condition === 'refurbished') cautions.push('Refurbished unit — confirm warranty and inspection terms.');
    if (it.condition === 'used') cautions.push('Used unit — inspect before purchase.');

    // ---- classification
    let kind = 'alternative';
    if (modelExact && !sizeConflict) kind = 'exact';
    else if ((modelFamilial || codeInName) && !mismatch) kind = 'exact';
    else if (!req.models.length && powerTotal && powerMatched === powerTotal && !mismatch) kind = 'exact';
    else if (!req.models.length && !powerTotal && dimTotal && dimMatched === dimTotal && !mismatch && coverage >= 0.55) kind = 'exact';
    else if (!req.models.length && !powerTotal && !dimTotal && !mismatch && coverage >= 0.8) kind = 'exact';

    // ---- confidence (spread within each class)
    let raw = 0.34 + 0.2;                      // category gate passed
    if (modelExact) raw += 0.34;
    else if (modelFamilial || codeInName) raw += 0.17;
    if (brandMatch) raw += 0.05;
    if (dimTotal) raw += 0.1 * (dimMatched / dimTotal);
    if (powerTotal) raw += 0.08 * (powerMatched / powerTotal);
    raw += 0.12 * coverage;
    if (Number(it.qty) >= req.quantity) raw += 0.03;
    raw -= 0.05 * mismatch;
    raw -= 0.01 * (cautions.length - mismatch);
    raw = Math.max(0, Math.min(1, raw));
    // exact → 71–97, alternative → 34–67 (never overlapping)
    const rel = kind === 'exact'
      ? 0.71 + 0.26 * Math.min(1, Math.max(0, (raw - 0.72) / 0.28))
      : 0.34 + 0.33 * Math.min(1, Math.max(0, (raw - 0.5) / 0.32));

    return {
      gate: true, kind: kind, rel: rel, reasons: reasons, cautions: cautions,
      modelExact: modelExact, modelFamilial: modelFamilial, catMatch: catMatch,
      brandMatch: brandMatch, coverage: coverage, dimMatched: dimMatched, dimTotal: dimTotal,
      dims: id
    };
  }


  /* "6205-2RS 52 mm" names no dimension: when the listing for that code has 52 mm as its
     OD or width, the number was not a bore */
  function dropWrongBoreGuess(req, inventory) {
    if (!req.bore_guessed || !req.dims.bore) return;
    const families = req.models.map(modelFamily).filter(Boolean);
    const other = (inventory || []).some((i) => families.indexOf(modelFamily(i.model_no)) > -1
      && itemDims(i).bore !== req.dims.bore
      && labelledSizes(i.specs).some((s) => s.label !== 'bore' && s.value === req.dims.bore));
    if (other) delete req.dims.bore;
  }

  function match(req, inventory, suppliers, buyerArea) {
    if (!req.category) req.category = categoryOfModel(req.models, inventory);
    dropWrongBoreGuess(req, inventory);
    const supById = {};
    (suppliers || []).forEach(function (s) { supById[s.id] = s; });
    const buyerGeo = ((window.SL_SEED || {}).AREA_GEO || {})[buyerArea] || { lat: 21.145, lng: 79.088 };
    const rows = [];

    (inventory || []).forEach(function (it) {
      if (it.status && it.status !== 'active') return;
      const sc = scoreItem(req, it);
      if (!sc.gate) return;
      const sup = supById[it.supplier_id];
      if (!sup) return;
      const dist = haversine(buyerGeo, { lat: sup.lat, lng: sup.lng });
      // proximity + supplier trust nudge the confidence a little (never reclassify)
      let rel = sc.rel;
      if (dist != null) rel += Math.max(0, 0.055 - dist * 0.0011);
      rel += Math.min(0.025, ((sup.rating || 4) - 4) * 0.02);
      rel = Math.max(0.2, Math.min(sc.kind === 'exact' ? 0.97 : 0.68, rel));
      rows.push({
        item: it, supplier: sup, distance_km: dist, kind: sc.kind,
        confidence: Math.round(rel * 100),
        reasons: sc.reasons.slice(), cautions: sc.cautions.slice(),
        dims: sc.dims, available_qty: it.qty,
        eta: it.lead_time_days === 0 ? 'Same-day pickup' : (it.lead_time_days + ' day' + (it.lead_time_days > 1 ? 's' : '') + ' lead'),
        total_price: (it.price || 0) * req.quantity
      });
    });

    rows.sort(function (a, b) {
      if (a.kind !== b.kind) return a.kind === 'exact' ? -1 : 1;
      return b.confidence - a.confidence;
    });
    const exact = rows.filter((r) => r.kind === 'exact');
    const alts = rows.filter((r) => r.kind === 'alternative');
    return { exact: exact.slice(0, 8), alternatives: alts.slice(0, 8), all: rows.slice(0, 16), buyerGeo: buyerGeo };
  }

  function explain(req, results) {
    const n = results.exact.length, a = results.alternatives.length;
    const lines = [];
    if (!n && !a) {
      return 'I could not find inventory matching "' + esc(req.raw || 'that part') + '". Try adding the part number, bore/OD size, brand, or quantity — or widen the radius and include refurbished stock.';
    }
    const parts = [];
    parts.push('Reading your request I identified ' + (req.category ? 'a <b>' + esc(req.category.toLowerCase()) + '</b> requirement' : 'an industrial spares requirement'));
    if (req.models.length) parts.push('part code <b>' + esc(req.models.slice(0, 2).join(' / ')) + '</b>');
    if (req.dims.bore || req.dims.od) parts.push('size ' + [req.dims.bore ? 'bore ' + req.dims.bore + ' mm' : '', req.dims.od ? 'OD ' + req.dims.od + ' mm' : ''].filter(Boolean).join(', '));
    if (req.brand) parts.push('brand <b>' + esc(req.brand) + '</b>');
    parts.push('quantity <b>' + req.quantity + '</b> ' + (req.unit || 'pcs'));
    lines.push(parts.join(', ') + '.');
    lines.push('I found <b>' + n + '</b> exact match' + (n === 1 ? '' : 'es') + ' and <b>' + a + '</b> potential alternative' + (a === 1 ? '' : 's') + ' within the Nagpur network.');
    if (n) {
      const top = results.exact.slice().sort((x, y) => x.distance_km - y.distance_km)[0];
      lines.push('Closest exact stock: <b>' + esc(top.supplier.name) + '</b>, ' + top.distance_km + ' km away, ' + (top.available_qty >= req.quantity ? 'full quantity available' : 'partial quantity') + ' at ' + money(top.item.price) + ' per ' + esc(top.item.unit || 'pcs') + '.');
    }
    if (a) {
      lines.push('Alternatives are listed separately — each one shows why it is similar and what to verify before ordering.');
    }
    if (req.priority === 'critical') lines.push('Flagged as <b>critical</b>: check same-day pickup and the nearest suppliers first.');
    return lines.join(' ');
  }

  function brainAdvice(results, req) {
    const tips = [];
    const ex = results.exact[0];
    if (ex) {
      tips.push('Send enquiries to your top 2 exact matches simultaneously' + (ex.supplier.response_mins ? ' — in the demo network first responses typically land in ~' + ex.supplier.response_mins + ' minutes.' : '.'));
      if (ex.distance_km != null && ex.distance_km < 12) tips.push(esc(ex.supplier.name) + ' is ' + ex.distance_km + ' km away — a same-day pickup avoids courier delay.');
    }
    const alt = results.alternatives[0];
    if (alt && alt.cautions.length) tips.push('For the alternative from ' + esc(alt.supplier.name) + ': ' + esc(alt.cautions[0]));
    if (req.priority === 'critical') tips.push('For an unplanned stoppage, buy matching stock now and place the OEM part on a planned order to keep a spare on the shelf.');
    if (!tips.length) tips.push('Add the OEM part number and bore/OD dimensions to sharpen matching accuracy.');
    return tips;
  }

  window.SL.ai = { parse, match, explain, brainAdvice, haversine, money, nf, dimsOf, itemDims, norm };
})();
