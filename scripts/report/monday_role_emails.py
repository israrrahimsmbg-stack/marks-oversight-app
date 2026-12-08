"""Build one Monday report email per head-office person, shaped to their role.

usage: python3 -I scripts/report/monday_role_emails.py <monday.txt from export_monday.cjs> <out_dir>
Writes <out_dir>/<key>.txt (first line = subject) for each person in RECIPIENTS.
The same rules go into the Power Automate flow (docs/MONDAY_REPORT_FLOW.md).
"""
import re, sys, os, collections

APP = "https://claude.ai/artifact/MWN2qAFNMptzPbTRZZVPWF"
OPS = re.compile(r"fire|smoke|alarm|drill|escape|legionella|HC-LEG|HC-FRA|FRA|Health & Safety|IronOak|maintenance|certificate|gas|EICR|EPC|water|HC-HS|HC-MNT|occupancy", re.I)
# role -> (greeting name, how many lines per section, focus filter or None, intro)
RECIPIENTS = {
  "mark":   ("Mark Horton", "mark.horton@estocare.co.uk", "director", 5, None,
             "Your director's summary: the headline numbers and the worst items in each area. Everything else is in the app."),
  "hamida": ("Hamida El Khamlichi", "hamida.el.khamlichi@estocare.co.uk", "compliance lead", 12, None,
             "Your full compliance and QA view: every area, with care records and QA actions in detail."),
  "zara":   ("Zara Hussain", "zara.hussain@estocare.co.uk", "operations (H&S, fire, property, maintenance, occupancy)", 12, OPS,
             "Your areas first: health and safety, fire and property, maintenance and occupancy. Other areas are shown as counts."),
  "zakir":  ("Zakir Hussain", "zakir@estocare.co.uk", "system admin", 12, None,
             "Full report, plus a note on where the data came from so you can check it."),
}

def parse(path):
    L = open(path).read().splitlines()
    secs = collections.OrderedDict(); cur = None
    for l in L[3:]:
        if l.startswith("=="): continue
        if not l.startswith("  - "):
            if l.strip(): cur = l.rstrip(":"); secs[cur] = []
            continue
        secs[cur].append(l[4:])
    return L, secs

import datetime
def nice(s):
    s = re.sub(r"(\d{4})-(\d{2})-(\d{2})", lambda m: datetime.date(int(m[1]), int(m[2]), int(m[3])).strftime("%-d %b %Y"), s)
    return re.sub(r"\b1 (home|audit)s\b", r"1 \1", s)

def short(s, n=95): return s if len(s) <= n else s[:n].rsplit(" ", 1)[0] + "…"

def tidy(name, items):
    if name.startswith("Out of date"):
        c = collections.Counter(items); seen = []
        for it in items:
            if it not in seen: seen.append(it)
        items = [f"{k} ({c[k]} residents)" if c[k] > 1 else k for k in seen]
    if name.startswith("Overdue actions"):
        items = [re.sub(r" \| Finding:.*?(\(\d+ days over\))$", r" \1", it) for it in items]
    out = []
    for it in items:
        m = re.match(r"(.*?)( \((?:\d+ days over|due [\d-]+)\))$", it)
        out.append(short(m.group(1)) + m.group(2) if m else short(it, 140))
    return out

def build(key, L, secs):
    name, addr, pos, cap, focus, intro = RECIPIENTS[key]
    week = L[0].split("week of ")[-1]
    rag = "RED" if "RED" in "\n".join(L[:6]) else "AMBER/GREEN"
    out = [f"QA weekly report ({name.split()[0]}): Hall Close {rag}, week of {week}",
           f"Good morning {name.split()[0]},", "",
           f"Here is this week's QA and compliance report for the South (Hall Close only for now), week of {week}. {intro}", "",
           "SUMMARY", f"Hall Close: {rag}"] + ["- " + x.strip() for x in L[1].split("·")] + [""]
    others = []
    for sec, raw in secs.items():
        items = tidy(sec, raw); total = len(raw)
        if focus is not None and not sec.startswith("IN DATE") and not sec.startswith("Coming up"):
            mine = [i for i in items if focus.search(i)]
            if len(mine) < len(items): others.append(f"- {sec}: {len(items) - len(mine)} more outside your areas")
            items = mine; total = len(mine)
        if not items: continue
        out.append(f"{sec.upper()} ({total})")
        out += ["- " + i for i in items[:cap]]
        if len(items) > cap: out.append(f"- …and {len(items) - cap} more in the app")
        out.append("")
    if others: out += ["OTHER AREAS (for information)"] + others + [""]
    if key == "zakir":
        out += ["DATA CHECK (admin only)", "- Source: Hall Close trackers on SharePoint, read by scripts/import/hall_close.py.",
                "- Sample data left in the app: none.", "- Staff by real name (private preview only); residents by reference only.", ""]
    out += [f"Open the app to see every item, who owns it and the next step:\n{APP}", "",
            "Residents are shown by reference only. Items marked 'Awaiting sign-off' in the app are not yet confirmed by the compliance lead.", "",
            f"Sent to: {name} ({pos}).", "Esto Care QA app"]
    return nice("\n".join(out))

if __name__ == "__main__":
    L, secs = parse(sys.argv[1]); os.makedirs(sys.argv[2], exist_ok=True)
    for k in RECIPIENTS:
        open(os.path.join(sys.argv[2], k + ".txt"), "w").write(build(k, L, secs))
