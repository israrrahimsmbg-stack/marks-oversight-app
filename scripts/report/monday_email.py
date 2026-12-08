import re,collections,sys
L=open(sys.argv[1]).read().splitlines()
secs=collections.OrderedDict(); cur=None
for l in L[3:]:
    if l.startswith('=='): continue
    if not l.startswith('  - '):
        if l.strip(): cur=l.rstrip(':'); secs[cur]=[]
        continue
    secs[cur].append(l[4:])
def short(s,n=95): return s if len(s)<=n else s[:n].rsplit(' ',1)[0]+'…'
out=["Good morning,","","Here is this week's QA and compliance report for the South (Hall Close only for now), week of " + L[0].split("week of ")[-1] + ".","",
"SUMMARY","Hall Close: RED"]
out+=["- "+x.strip() for x in L[1].split('·')]
out.append("")
for name,items in secs.items():
    if name.startswith('Out of date'):
        c=collections.Counter(); order=[]
        for it in items:
            k=it
            if k not in c: order.append(k)
            c[k]+=1
        items=[f"{k} ({c[k]} residents)" if c[k]>1 else k for k in order]
    if name.startswith('Overdue actions'):
        items=[re.sub(r' \| Finding:.*?(\(\d+ days over\))$',r' \1',it) for it in items]
    cap=12
    out.append(name.upper()+f" ({len(secs[name])})")
    for it in items[:cap]:
        m=re.match(r'(.*?)( \((?:\d+ days over|due [\d-]+)\))$',it)
        out.append("- "+(short(m.group(1))+m.group(2) if m else short(it,140)))
    if len(items)>cap: out.append(f"- …and {len(items)-cap} more in the app")
    out.append("")
out+=["Open the app to see every item, who owns it and the next step: https://claude.ai/artifact/MWN2qAFNMptzPbTRZZVPWF","",
"Residents are shown by reference only. Items marked 'Awaiting sign-off' in the app are not yet confirmed by the compliance lead.","",
"Esto Care QA app"]
open(sys.argv[2],'w').write("\n".join(out))
# usage: node scripts/report/export_monday.cjs /tmp/monday.txt && python3 -I scripts/report/monday_email.py /tmp/monday.txt /tmp/email.txt
