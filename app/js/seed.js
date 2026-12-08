/* ===================== data: one house at a time =====================
   Which homes show comes from config/homes.json (enabled: true), in Mark's rollout order.
   Each home's REAL data lives in data/homes/<id>.json (HOME_DATA, inlined by the build).
   Anything a home's file leaves empty falls back to SAMPLE data generated here, and the
   app says on screen which parts are real and which are sample.
   Sample people, resident references and findings are INVENTED (CLAUDE.md rule 3).
   Sample dates are generated relative to "today" so the demo always looks current. */

const ROLLOUT = HOMES_CONFIG.homes.filter(x => x.enabled).map(x => [x.id, x.name]);
const HOME_CFG = Object.fromEntries(HOMES_CONFIG.homes.map(x => [x.id, x]));
const filled = v => v !== null && v !== undefined && v !== "";
const FIRST = ["Aisha","Ben","Chloe","Dan","Ella","Femi","Grace","Hari","Isla","Jon","Kemi","Liam","Maya","Nia","Omar","Priya","Ravi","Sana","Tom","Uma","Vik","Wren","Yusuf","Zoe","Alex","Bea","Cal","Dee","Eli","Faye","Gus","Hana","Ivo","Jas","Kai","Lola","Max","Noor","Ola","Pip"];
const LAST = ["Archer","Bell","Clarke","Dale","Evans","Fox","Grant","Hale","Irwin","Jones","Khan","Lane","Moss","Nash","Owen","Patel","Reid","Shaw","Todd","Vale","Webb","Young"];

function rng(seed){ let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function mondayOnOrBefore(iso){ const d = new Date(iso + "T00:00:00Z"); const back = (d.getUTCDay() + 6) % 7; return QA.addDays(iso, -back); }

function seed(t){
  const R = rng(20261126);
  const pick = a => a[Math.floor(R() * a.length)];
  let nameN = 0;
  const person = () => { const n = `${FIRST[nameN % FIRST.length]} ${LAST[(nameN * 7) % LAST.length]}`; nameN++; return n; };
  const qs = mondayOnOrBefore(addD(t, -52));
  const S = { v:2, created:new Date().toISOString(), session:{ userId:"u-dir", today:null, home:"all" },
    settings:{ headOfficeFrom:"first", mondayTime:"07:00", digestTime:"08:00", shadowWeeks:1 },
    levels: clone(CFG.levels), matrix: clone(QA.DEFAULT_MATRIX), caps: Object.fromEntries(Object.entries(QA.CAPABILITIES).map(([k,v]) => [k, v.roles.slice()])),
    homes:{}, users:{}, records:{}, actions:{}, registers:{ fire:{}, residents:{}, trackers:[], capacity:[], maintenance:[], onboarding:[], staff:[] }, activity:[], signoff:{} };

  // head office (invented names; roles mirror Mark, Hamida, Nafisa, Zara and Zakir)
  const HO = [["u-dir","Daniel Price","director","Director, South"],["u-qa","Amira Khan","head_compliance","Compliance & QA lead"],["u-fin","Noor Ahmed","finance","Finance lead"],
    ["u-ops","Zoe Hart","operations","Operations & housing"],["u-adm","Zain Malik","super_admin","Business analyst / app builder"],["u-view","Visiting auditor","viewer","Read-only demo account"]];
  HO.forEach(([id, name, role, title]) => S.users[id] = { id, name, role, title, homes: role === "viewer" ? ["hall-close"] : [], email: name.toLowerCase().replace(/[^a-z]+/g,".") + "@example.org", alerts:true });

  if (PEOPLE && PEOPLE.head_office) for (const [id, p] of Object.entries(PEOPLE.head_office)) if (S.users[id]) Object.assign(S.users[id], p, { real:true });

  ROLLOUT.forEach(([id, name], i) => {
    const hc = HOME_CFG[id], real = HOME_DATA[id] || {};
    const status = hc.status || "planned";
    const modules = Object.fromEntries(MODS.map(m => [m.key, i === 0 ? true : m.wave === 1]));
    const staff = { service_manager:[], deputy_manager:[], team_leader:[], support_worker:[] };
    const mk = (role, title) => { const uidv = `u-${id}-${role}-${staff[role].length + 1}`; S.users[uidv] = { id:uidv, name:person(), role, title:`${title}, ${name}`, homes:[id], email:`${uidv}@example.org`, alerts:true }; staff[role].push(uidv); };
    mk("service_manager","Service manager");
    if (hc.deputy !== false) mk("deputy_manager","Deputy manager");
    for (let k = 0; k < (hc.team_leaders || 1); k++) mk("team_leader","Team leader");
    mk("support_worker","Support worker"); mk("support_worker","Support worker");
    S.homes[id] = { id, name, order:HOMES_CONFIG.homes.indexOf(hc) + 1, status, wave: i < 2 ? 1 : i < 6 ? 2 : 3, quarterStart: filled(real.quarter_start) ? real.quarter_start : qs, modules, staff,
      data: { source: real.source || null, asOf: real.as_of || null, real: [] },
      golive: status === "live" ? addD(t, -10) : status === "shadow" ? addD(t, 9) : null, notes: id === "hall-close" ? "Pilot home. Every tracker is switched on." : "" };
  });
  S.users["u-view"].homes = ROLLOUT.slice(0, 2).map(x => x[0]);

  // check records for homes that are running
  const live = Object.values(S.homes).filter(hm => hm.status === "live" || hm.status === "shadow");
  for (const hm of live) for (const m of MODS) {
    if (!hm.modules[m.key] || !m.chain) continue;
    const checks = QA.checksForModule(CFG, hm, m);
    for (const c of checks) {
      const late = diffD(c.due, t);
      const qsList = QA.questionsFor(m, c.level);
      const answerSet = q => CFG.answer_sets[q.answers].options;
      const fill = badN => { const a = {}; const badIdx = new Set(); while (badIdx.size < Math.min(badN, qsList.length)) badIdx.add(Math.floor(R() * qsList.length)); qsList.forEach((q, i) => { const o = answerSet(q); a[i] = badIdx.has(i) ? (CFG.answer_sets[q.answers].bad[0]) : (R() < .08 && o.includes("N/A") ? "N/A" : o.find(x => !CFG.answer_sets[q.answers].bad.includes(x) && x !== "N/A")); }); return a; };
      const owner = QA.ownerRole(m, c.level, CFG, hm);
      const by = (hm.staff[owner] || [])[0] || hm.staff.service_manager[0];
      const done = (bad, note) => { S.records[c.id] = { answers: fill(bad), submitted:true, submittedAt: addD(c.due, -Math.floor(R()*2)) + "T16:20:00Z", submittedBy: by, evidence: bad ? (note || "Issues found and discussed with staff. Actions raised.") : "All checked against the records." }; };
      if (late < 0) { if (late > -4 && R() < .35 && qsList.length) S.records[c.id] = { answers: Object.fromEntries(qsList.slice(0, 3).map((q, i) => [i, answerSet(q)[0]])), submitted:false }; continue; }
      // Hall Close story: one blank template submitted, the latest weekly finance not done
      if (hm.id === "hall-close" && m.key === "finance" && c.level === "weekly" && c.n === 4) { S.records[c.id] = { answers:{}, submitted:true, submittedAt: c.due + "T18:00:00Z", submittedBy: by, evidence:"" }; continue; }
      if (c.level === "weekly" && late >= 1 && late <= 7 && (m.key === "finance" || (m.key === "medication" && hm.id === "pendragon"))) continue;
      if (c.level === "weekly" && m.key === "health_safety" && hm.id === "hall-close" && late >= 1 && late <= 4) continue;
      if (c.level === "monthly" && c.deps.some(d => !(S.records[d] && S.records[d].submitted && Object.keys(S.records[d].answers).length))) continue;
      if (c.level === "twice_weekly" && R() < .2) continue;
      if (c.level === "weekly_update" && late < 10 && R() < .5) continue;
      if (m.key === "medication" && c.level === "weekly" && hm.id === "hall-close" && c.n === 3) { S.records[c.id] = { onHold:{ reason:"Medicines moved to the pharmacy while the room is refitted", review: addD(t, 3) }, answers:{} }; continue; }
      const bad = R() < .45 ? Math.ceil(R() * 3) : 0;
      done(bad);
    }
  }

  const hasReal = (id, k) => Array.isArray((HOME_DATA[id] || {})[k]) && HOME_DATA[id][k].length > 0;
  // actions: invented findings modelled on the kinds of things the trackers record
  const A = (hm, mod, finding, action, priority, o) => {
    if (!S.homes[hm] || hasReal(hm, "actions")) return;
    const n = Object.values(S.actions).filter(a => a.homeId === hm && a.module === mod).length + 1;
    const ref = `${hm === "hall-close" ? "HC" : "PN"}-${MOD[mod].short.replace("&","")}-${String(n).padStart(3,"0")}`;
    const id = "a-" + ref.toLowerCase();
    const home = S.homes[hm];
    const ownerId = o.owner === null ? null : (home.staff[o.owner || "service_manager"] || [])[0];
    S.actions[id] = { id, ref, homeId:hm, module:mod, source:o.source || "", finding, action, priority, ownerId, identified: addD(t, o.id ?? -30), target: o.target == null ? null : addD(t, o.target), updateDue: o.update != null ? addD(t, o.update) : null,
      nextStep: o.next || "", nextStepDate: o.nd != null ? addD(t, o.nd) : null,
      status: o.status || "Not started", evidence: o.evidence || "", verifiedBy: o.verifiedBy || null, verifiedOn: o.verifiedOn ? addD(t, o.verifiedOn) : null, hold: o.hold || null,
      comments: (o.comments || []).map(([d, by, text]) => ({ at: addD(t, d) + "T10:00:00Z", by, text })), createdBy:"u-qa" };
  };
  A("hall-close","finance","Missing balance checks and second signatures on several days","Check the missing entries, find out why, and evidence corrective checks with independent signatures.","High",{ source:"Week 1", target:-12, owner:"deputy_manager", status:"In progress", next:"Deputy to go through the rota with the service manager", nd:2, comments:[[-20,"u-hall-close-deputy_manager-1","Spoke to the team at handover; checking the rota for who was on."]] });
  A("hall-close","finance","Taxi receipts missing and some balance checks not done","Verify taxi spending through other evidence and keep the records together.","High",{ source:"Week 2", target:null, owner:"deputy_manager" });
  A("hall-close","finance","Carried-forward balance not entered","Correct the ledger carry-forward and independently check the reconciliation.","High",{ source:"Week 2", target:4, owner:"team_leader", status:"Awaiting evidence", next:"Upload the corrected ledger page", nd:3 });
  A("hall-close","finance","Two audit forms uploaded blank","Ask for completed, signed audits. Do not report the week as done until they are supplied.","High",{ source:"Week 4", target:-3, owner:"service_manager" });
  A("hall-close","finance","Receipt missing for a small purchase","Get other proof for the purchase, record why the receipt is missing and get manager review.","Medium",{ source:"Week 5", target:6, owner:"team_leader", status:"Awaiting sign-off", evidence:"Bank card statement line attached to the ledger." });
  A("hall-close","finance","Lone-working signature process not confirmed","Confirm how the lone-working policy applies to signing, and record any exceptions.","Medium",{ source:"Week 5", target:null, owner:null });
  A("hall-close","finance","MCA for money management out of date for one resident (R03)","Ask the social worker for a review; record the best-interest decision when held.","High",{ source:"Capacity register", target:10, owner:"service_manager", status:"In progress", next:"Social worker review booked", nd:6 });
  A("hall-close","medication","Controlled drug second signatures missing (lone working)","Agree how CDs are double-signed on lone-working shifts and brief staff.","High",{ source:"Week 1", target:-5, owner:"deputy_manager", status:"In progress", next:"Brief staff at the team meeting", nd:-1 });
  A("hall-close","medication","Fridge temperatures not recorded on some days","Put the temperature log next to the fridge and check it daily for two weeks.","Medium",{ source:"Week 2", target:2, owner:"team_leader", status:"In progress", update:-1 });
  A("hall-close","medication","Stock not enough for the next cycle","Check the ordering cycle with the pharmacy.","Medium",{ source:"Week 2", target:-9, owner:"deputy_manager", status:"Completed", evidence:"Pharmacy confirmed new order dates.", verifiedBy:"u-hall-close-service_manager-1", verifiedOn:-8 });
  A("hall-close","health_safety","Upstairs hallway and bedroom lighting not working","Report to IronOak and chase a repair date.","High",{ source:"Week 3", target:-2, owner:"service_manager", status:"Awaiting evidence", next:"Operations lead meeting IronOak about the electrician's visit", nd:1, comments:[[-6,"u-ops","IronOak say an electrician is booked."]] });
  A("hall-close","health_safety","No hot water upstairs; radiators not heating","Emergency repair request to the landlord; portable heaters risk-assessed meanwhile.","High",{ source:"Week 3", target:-1, owner:"service_manager", status:"In progress" });
  A("hall-close","health_safety","CO alarm check left blank every week","Test the CO alarms and add them to the weekly walk-round.","High",{ source:"Weeks 1-4", target:null, owner:"team_leader" });
  A("hall-close","qa_audit","Support plans not reviewed in the last 6 months for two residents","Review both support plans with the residents and record the review.","Medium",{ source:"QA visit", id:-16, target:12, owner:"service_manager", status:"In progress", update:-2, next:"Review meetings booked with both residents", nd:4 });
  A("hall-close","qa_audit","Staff meeting minutes not on file","File the last three months of minutes on the drive.","Low",{ source:"QA visit", id:-16, target:5, owner:"deputy_manager", status:"Not started" });
  A("hall-close","infection_control","Cleaning schedule gaps at weekends","Add a weekend sign-off to the cleaning schedule.","Medium",{ source:"Quarterly audit", target:-20, owner:"team_leader", status:"On hold", hold:{ reason:"New cleaning contract starts next month", review: addD(t, 21) } });
  A("pendragon","finance","Petty cash float not reconciled","Reconcile the float and record the result weekly.","High",{ source:"Week 3", target:-4, owner:"team_leader", status:"Not started" });
  A("pendragon","medication","PRN protocol missing for one medicine","Ask the GP for a PRN protocol and add it to the MAR folder.","High",{ source:"Week 5", target:3, owner:"deputy_manager", status:"In progress" });
  A("pendragon","health_safety","Trip hazard by the back door","Fix the threshold strip.","Medium",{ source:"Week 6", target:7, owner:"service_manager", status:"Not started" });

  // fire log and certificates (rated by the tested rules engine in src/rules)
  const fireRules = RULES_CONFIG.rules.filter(r => ["fire","property"].includes(r.category));
  for (const hm of Object.values(S.homes)) {
    S.registers.fire[hm.id] = {};
    for (const r of fireRules) {
      if (r.key === "loler_hoist" || (r.key === "hmo_licence" && hm.id !== "pendragon")) { S.registers.fire[hm.id][r.key] = { applicable:false }; continue; }
      const ivDays = r.interval.unit === "day" ? r.interval.n : r.interval.unit === "month" ? r.interval.n * 30 : r.interval.n * 365;
      const ago = Math.floor(R() * ivDays * (hm.id === "hall-close" && r.key === "emergency_lighting_monthly" ? 1.5 : 1.05));
      const last = addD(t, -ago);
      S.registers.fire[hm.id][r.key] = r.kind === "certificate" ? { last_done:last, expires: QA.addInterval(last, r.interval) } : { last_done:last };
    }
    // the motivating example: a weekly fire log missed for over a week; and a gas certificate about to expire
    if (hm.id === "hall-close") S.registers.fire[hm.id].fire_alarm_weekly_test = { last_done: addD(t, -11) };
    if (hm.id === "pendragon") S.registers.fire[hm.id].gas_safety = { last_done: addD(t, -345), expires: addD(t, 20) };
  }
  // resident references and care records (support plans, risk assessments, reviews, funding, DoLS): per person, rated by src/rules
  const careRules = RULES_CONFIG.rules.filter(r => r.category === "care_records");
  for (const hm of live) {
    const pre = hm.id === "hall-close" ? "HC" : "PN";
    const nRes = (HOME_DATA[hm.id] || {}).residents;
    S.registers.residents[hm.id] = Array.from({ length: filled(nRes) ? nRes : hm.id === "hall-close" ? 5 : 4 }, (_, i) => `${pre}-R0${i+1}`);
    S.registers.fire[hm.id] = S.registers.fire[hm.id] || {};
    S.registers.residents[hm.id].forEach((ref, i) => {
      for (const r of careRules) {
        const key = r.key + "@" + ref;
        if (r.key === "dols_authorisation" && i !== 1) { S.registers.fire[hm.id][key] = { applicable:false }; continue; }
        const ivDays = r.interval.unit === "month" ? r.interval.n * 30 : r.interval.n * 365;
        let ago = Math.floor(R() * ivDays * 0.9);
        // the QA visit finding: two support plans not reviewed in 6 months at Hall Close
        if (hm.id === "hall-close" && r.key === "support_plan_review" && (i === 1 || i === 3)) ago = 200 + i * 5;
        if (hm.id === "pendragon" && r.key === "funding_package_review" && i === 2) ago = 350;
        const last = addD(t, -ago);
        S.registers.fire[hm.id][key] = r.kind === "certificate" ? { last_done:last, expires: QA.addInterval(last, r.interval) } : { last_done:last };
      }
    });
  }
  // tracker register: one file per home per area, fixed paths (Mark, 25 Nov: no copies)
  for (const hm of live) for (const m of MODS.filter(x => hm.modules[x.key] && x.tracker)) {
    const area = m.label.replace(/ & /g, " and ");
    S.registers.trackers.push({ id:uid(), homeId:hm.id, module:m.key, path:`HomesCentral/Audits/CCC/${hm.name}/Audits 2026/${area}/${hm.name} ${area} tracker.xlsx`, tables: m.chain ? "Weekly, Monthly, Quarterly, Actions" : "Register, Actions", lastSynced: addD(t, m.key === "health_safety" && hm.id === "pendragon" ? -3 : 0) + "T02:0" + Math.floor(R() * 9) + ":00Z", copies: hm.id === "hall-close" && m.key === "medication" ? [`HomesCentral/Audits/CCC/${hm.name}/Audits 2026/Medication/${hm.name} Medication tracker - Copy.xlsx`] : [] });
  }
  // finance capacity register (MCA / best interest), onboarding, maintenance, staff
  for (const hm of live) {
    const pre = hm.id === "hall-close" ? "HC" : "PN";
    ["MCA: managing money","Best-interest decision","Financial support plan","Appointee / deputyship","MCA: managing money"].forEach((type, i) => {
      const review = addD(t, i === 2 ? -6 : Math.floor(R() * 300) - 20);
      S.registers.capacity.push({ id:uid(), homeId:hm.id, ref:`${pre}-R0${i+1}`, type, held: i !== 4 || hm.id !== "hall-close", review, notes: i === 4 && hm.id === "hall-close" ? "Not on file. Ask the social worker." : "" });
    });
    [["Upstairs lighting","Electrical","High",-12,-2,"Awaiting contractor"],["Hot water upstairs","Plumbing / heating","High",-12,-1,"Awaiting contractor"],["Bathroom extractor fan","Ventilation","Medium",-30,5,"Open"],["Garden gate latch","External","Low",-40,-10,"Open"],["Kitchen cupboard door","Fixtures","Low",-20,-14,"Completed"]].forEach(([issue, area, pri, rep, tgt, st], i) => {
      if ((hm.id !== "hall-close" && i > 2) || hasReal(hm.id, "maintenance")) return;
      S.registers.maintenance.push({ id:uid(), homeId:hm.id, ref:`${pre}-MNT-${String(i+1).padStart(3,"0")}`, issue, area, priority:pri, reported:addD(t, rep), target:addD(t, tgt), who: i < 2 ? "Landlord (IronOak)" : "Esto Care maintenance", status:st });
    });
    [["R06", -9], ["R07", -2]].forEach(([r, moved]) => {
      if (hm.id !== "hall-close" && r === "R07") return;
      S.registers.onboarding.push({ id:uid(), homeId:hm.id, ref:`${pre}-${r}`, moveIn:addD(t, moved), docs:{ "Care and support plan": moved < -7, "Risk assessments": true, "MCA (if needed)": false, "Tenancy / licence signed": true, "Funding agreement": moved < -5 } });
    });
    for (let i = 1; i <= 6; i++) {
      S.registers.staff.push({ id:uid(), homeId:hm.id, ref:`${pre}-S${String(i).padStart(2,"0")}`, role: i === 1 ? "Team leader" : "Support worker",
        supervision: addD(t, -Math.floor(R() * 75)), training:{ "Safeguarding adults": addD(t, Math.floor(R() * 400) - 40), "Medication competency": addD(t, Math.floor(R() * 360) - 30), "Fire safety": addD(t, Math.floor(R() * 360) - 20), "Oliver McGowan Tier 1": addD(t, Math.floor(R() * 900) - 60) } });
    }
  }
  applyRealData(S, t);
  const realHomes = Object.values(S.homes).filter(x => x.data.real.length);
  S.activity.push({ at:new Date().toISOString(), by:"u-adm", text: realHomes.length ? `Data loaded. Real data for ${realHomes.map(x => x.name).join(", ")} (${realHomes.map(x => x.data.real.join(", ")).join("; ")}); everything else is sample.` : "Demo data created. Every record is sample data; people and resident references are invented." });
  return S;
}

/* Lay each home's real data (data/homes/<id>.json) over the sample. Only filled values count. */
function applyRealData(S, t){
  for (const hm of Object.values(S.homes)) {
    const real = HOME_DATA[hm.id]; if (!real) continue;
    const tag = k => { if (!hm.data.real.includes(k)) hm.data.real.push(k); };
    const byRole = role => (hm.staff[role] || [])[0] || hm.staff.service_manager[0];
    // with real data, staff are shown by role only (no real or invented names next to real records)
    for (const ids of Object.values(hm.staff)) ids.forEach((uidv, k) => { const u = S.users[uidv]; const r = u.title.split(",")[0]; const named = (((PEOPLE || {}).homes || {})[hm.id] || {})[u.role]; if (named && named[k]) { u.name = named[k]; u.real = true; } else u.name = `${hm.name} ${r.toLowerCase()}${ids.length > 1 ? " " + (k + 1) : ""}`; });
    if (filled(real.quarter_start)) tag("quarter dates");
    if (filled(real.residents)) tag("number of residents");
    // fire log and certificates
    const fc = real.fire_and_certificates || {};
    for (const [key, v] of Object.entries(fc)) {
      if (!v || key.startsWith("_")) continue;
      if (v.applicable === false) { S.registers.fire[hm.id][key] = { applicable:false }; tag("fire and certificates"); continue; }
      if (!filled(v.last_done) && !filled(v.expires)) continue;
      S.registers.fire[hm.id][key] = Object.assign({}, S.registers.fire[hm.id][key], filled(v.last_done) ? { last_done:v.last_done } : {}, filled(v.expires) ? { expires:v.expires } : {}, { real:true });
      tag("fire and certificates");
    }
    // check records from the trackers
    if (Array.isArray(real.checks) && real.checks.length) {
      // a module with real tracker data shows ONLY real records: drop its sample records first
      for (const mk of new Set(real.checks.map(c => c.module))) { const m = MODS.find(x => x.key === mk); if (m) for (const chk of QA.checksForModule(CFG, hm, m)) delete S.records[chk.id]; }
      for (const c of real.checks) {
        const m = MODS.find(x => x.key === c.module); if (!m) continue;
        const chk = QA.checksForModule(CFG, hm, m).find(x => x.level === c.level && x.n === c.n); if (!chk) continue;
        if (c.on_hold) { S.records[chk.id] = { onHold:{ reason:c.on_hold, review:null }, answers:{}, real:true }; continue; }
        const qsList = QA.questionsFor(m, chk.level);
        const answers = {};
        if (Array.isArray(c.answers) && c.answers.length) c.answers.forEach((a, i) => { if (a && i < qsList.length) answers[i] = a; });
        else if (!c.blank) qsList.forEach((q, i) => { const set = CFG.answer_sets[q.answers]; answers[i] = i < (c.not_met || 0) ? set.bad[0] : set.options.find(x => !set.bad.includes(x) && x !== "N/A"); });
        S.records[chk.id] = filled(c.submitted_on) ? { answers, submitted:true, submittedAt:c.submitted_on + "T12:00:00Z", submittedBy:byRole(c.by_role || "team_leader"), evidence:c.note || "", real:true } : { answers:{}, submitted:false, real:true };
      }
      tag("tracker checks");
    }
    // modules whose trackers show nothing done this quarter: clear sample records, leave the checks not done
    for (const [mk, reason] of Object.entries(real.no_records || {})) {
      const m = MODS.find(x => x.key === mk); if (!m) continue;
      for (const chk of QA.checksForModule(CFG, hm, m)) delete S.records[chk.id];
      hm.data.notes = (hm.data.notes || []).concat(`${m.label}: ${reason}`); tag(m.label.toLowerCase());
    }
    // modules whose trackers keep no dated log: put their checks on hold with the reason
    for (const [mk, reason] of Object.entries(real.on_hold_modules || {})) {
      const m = MODS.find(x => x.key === mk); if (!m) continue;
      for (const chk of QA.checksForModule(CFG, hm, m)) S.records[chk.id] = { onHold:{ reason, review:null }, answers:{}, real:true };
    }
    // care records per resident (support plan, risk assessments, reviews)
    if (real.care_records && Object.keys(real.care_records).length) {
      const pre = "HC";
      const refs = Object.keys(real.care_records).map(r => `${pre}-${r}`);
      for (const old of S.registers.residents[hm.id] || []) for (const k of Object.keys(S.registers.fire[hm.id])) if (k.endsWith("@" + old)) delete S.registers.fire[hm.id][k];
      S.registers.residents[hm.id] = refs;
      const careRules = RULES_CONFIG.rules.filter(r => r.category === "care_records");
      for (const [r, items] of Object.entries(real.care_records)) for (const rule of careRules) {
        const v = items[rule.key];
        S.registers.fire[hm.id][`${rule.key}@${pre}-${r}`] = v ? { last_done:v.last_done || null, note:v.note || "", real:true } : { last_done:null, note:"Not in the trackers", real:true };
      }
      tag("care records");
    }
    if (Array.isArray(real.onboarding) && real.onboarding.length) {
      S.registers.onboarding = S.registers.onboarding.filter(x => x.homeId !== hm.id).concat(real.onboarding.map(o => ({ id:uid(), homeId:hm.id, ref:`HC-${o.ref}`, moveIn:o.move_in, docs:o.docs, real:true })));
      tag("occupancy");
    }
    if (Array.isArray(real.staff) && real.staff.length) {
      S.registers.staff = S.registers.staff.filter(x => x.homeId !== hm.id).concat(real.staff.map(x => ({ id:uid(), homeId:hm.id, ref:`HC-${x.ref}`, role:x.role, supervision:x.supervision, training:x.training || {}, real:true })));
      tag("supervision");
    }
    // actions
    if (Array.isArray(real.actions) && real.actions.length) {
      for (const id of Object.keys(S.actions)) if (S.actions[id].homeId === hm.id) delete S.actions[id];
      const pre = (hm.name.match(/\b[A-Z]/g) || ["X"]).join("").slice(0, 2);
      const perMod = {};
      real.actions.forEach((a, i) => {
        perMod[a.module] = (perMod[a.module] || 0) + 1;
        const short = ((MOD[a.module] || {}).short || "ACT").replace("&", "");
        let ref = a.tracker_ref && !/\s/.test(a.tracker_ref) ? a.tracker_ref : `${pre}-${short}-${String(perMod[a.module]).padStart(3, "0")}`;
        if (Object.values(S.actions).some(x => x.ref === ref)) ref = `${ref}-${i + 1}`;
        const id = "a-" + ref.toLowerCase().replace(/[^a-z0-9-]/g, "-");
        S.actions[id] = { id, ref, homeId:hm.id, module:a.module, source:a.source || "", finding:a.finding || "", action:a.action || "", priority:a.priority || "Medium",
          ownerId: a.owner_role ? byRole(a.owner_role) : null, identified:a.identified || t, target:a.target || null, updateDue:null, nextStep:a.next_step || "", nextStepDate:null,
          status:a.status || "Not started", evidence:a.evidence || "", verifiedBy:null, verifiedOn:null, hold:null, comments:[], createdBy:"u-qa", real:true };
      });
      tag("actions");
    }
    // maintenance log
    if (Array.isArray(real.maintenance) && real.maintenance.length) {
      const pre = (hm.name.match(/\b[A-Z]/g) || ["X"]).join("").slice(0, 2);
      S.registers.maintenance = S.registers.maintenance.filter(x => x.homeId !== hm.id);
      real.maintenance.forEach((x, i) => S.registers.maintenance.push({ id:uid(), homeId:hm.id, ref:`${pre}-MNT-${String(i + 1).padStart(3, "0")}`, issue:x.issue, area:x.area || "", priority:x.priority || "Medium", reported:x.reported, target:x.target || null, who:x.who || "", status:x.status || "Open", note:x.note || "", real:true }));
      tag("maintenance");
    }
    // sample registers with invented resident or staff details would read as real next to real data: drop them
    if (hm.data.real.length) {
      S.registers.capacity = S.registers.capacity.filter(x => x.homeId !== hm.id);
      if (!(real.onboarding || []).length) S.registers.onboarding = S.registers.onboarding.filter(x => x.homeId !== hm.id);
      if (!(real.staff || []).length) S.registers.staff = S.registers.staff.filter(x => x.homeId !== hm.id);
    }
    const realMods = new Set([...(real.checks || []).map(c => c.module), ...(real.actions || []).map(a => a.module), ...(real.maintenance || []).length ? ["maintenance"] : [], ...Object.keys(real.fire_and_certificates || {}).length ? ["fire_property"] : [],
      ...Object.keys(real.no_records || {}), ...Object.keys(real.on_hold_modules || {}), ...Object.keys(real.care_records || {}).length ? ["care_records"] : [], ...(real.staff || []).length ? ["supervision_training"] : []]);
    hm.data.sampleModules = MODS.filter(m => hm.modules[m.key] && !realMods.has(m.key)).map(m => m.label);
    // tracker file paths
    for (const [mod, path] of Object.entries(real.trackers || {})) {
      const row = S.registers.trackers.find(x => x.homeId === hm.id && x.module === mod);
      if (row && filled(path)) { row.path = path; tag("tracker paths"); }
    }
  }
}
