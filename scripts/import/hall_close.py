"""Read Hall Close's trackers (downloaded from SharePoint) into data/homes/hall-close.json.
Usage: python3 -I scripts/import/hall_close.py data/homes/hall-close.json <folder with fin.xlsx med.xlsx hs.xlsx cert.xlsx flog.xlsx mnt.xlsx>
Resident names, initials and health details are removed (R01 to R07); staff appear by role only.
Copy and adapt this file for the next home. Needs openpyxl (MIT) where it runs; it is not an app dependency."""
import openpyxl, json, re, datetime, sys
X=sys.argv[2].rstrip('/')+'/'
def wb(f): return openpyxl.load_workbook(X+f, data_only=True)
def d(v):
  if isinstance(v,(datetime.datetime,datetime.date)): return v.strftime('%Y-%m-%d')
  return None
def rows_with_header(ws, first):
  rows=list(ws.iter_rows(values_only=True))
  for i,r in enumerate(rows):
    if r and r[0]==first:
      hdr=[str(c).strip() if c else '' for c in r]
      return [dict(zip(hdr,x)) for x in rows[i+1:] if x and x[0]]
  return []
# resident initials -> references (order of the occupancy tracker); staff names removed
REFS={'PG':'R01','DH':'R02','MA':'R04','PD':'R06','GH':'R07'}
def anon(s):
  if not s: return ''
  s=str(s)
  s=re.sub(r'\bMR\b','a resident',s)
  for k,v in REFS.items(): s=re.sub(r'\b'+k+r'\b',v,s)
  s=re.sub(r'\bHamida\b','the compliance lead',s); s=re.sub(r'\bZara\b','the operations lead',s)
  s=re.sub(r'\b(Lisa Smith|Bala|Jessica|Lisa|Sara|Sarah|Reece Tillson|Reece|Susana Yauvoli|Susana|Kerry Saxton|Kerry|Sylvester|Max|Zo\w*)\b','staff',s)
  s=re.sub(r'\s*broken by R\d\d','  broken',s)
  s=re.sub(r'undertaken by [A-Z][a-z]+ [A-Z][a-z]+ of','undertaken by',s)
  s=re.sub(r'^a resident ','A resident\'s ',s)
  return re.sub(r'\s+',' ',s).strip()
def status(s):
  s=(s or '').strip().lower()
  return {'not started':'Not started','open':'Not started','review':'Not started','in progress':'In progress','awaiting evidence':'Awaiting evidence','awaiting sign-off':'Awaiting sign-off','completed':'Completed','on hold':'On hold'}.get(s,'Not started')
out={"_about":"Real data for Hall Close, read from the Hall Close trackers on SharePoint on 8 Dec 2026 by scripts in the QA app thread. Resident names, initials and health details are removed: residents appear as R01 to R07 and staff by role only. Any value left null, or any list left empty, falls back to SAMPLE data in the preview.",
 "home":"hall-close","source":"Hall Close trackers on SharePoint (HomesCentral Audits 2026; South site Health & Safety Compliance Trackers)","as_of":"2026-12-08",
 "quarter_start":"2026-10-05","residents":7,"fire_and_certificates":{},"checks":[],"actions":[],"maintenance":[],"trackers":{}}
# ---- finance weekly
w=wb('fin.xlsx')['Weekly Finance Audits']
fq=["Cash balances reconciled","All receipts present","Petty cash float reconciled","Resident money balances checked","Individual finance ledgers current","Transactions authorised","Resident choice/consent evidenced","MCA/appointee arrangements checked","Purchases matched to receipts","No unexplained cash shortages","Bank/card records reconciled","Invoices/payment records current","Benefits/rent issues escalated","Cash and cards securely stored","Financial safeguarding signs reviewed","Financial records confidential","Outstanding discrepancies followed up","Management spot-check evidenced"]
for r in rows_with_header(w,'Week'):
  n=r['Week']; 
  if not isinstance(n,int): continue
  ans=[ {'Met':'Met','Not Met':'Not met','N/A':'N/A'}.get((r.get(q) or '').strip()) for q in fq]
  note=anon(r.get('Evidence / comments'))
  blank=(not any(ans)) and 'BLANK' in note.upper()
  if not any(ans) and not blank: continue
  wc=d(r['Week commencing']); due=(datetime.date.fromisoformat(wc)+datetime.timedelta(days=6)).isoformat()
  out['checks'].append({"module":"finance","level":"weekly","n":n,"submitted_on":due,"by_role":"team_leader","answers":ans,"blank":blank,"note":note[:300]})
# ---- medication weekly
w=wb('med.xlsx')['Weekly Audits']
mcols=['MAR / eMAR %','Stock %','Controlled Drugs %','PRN %','Storage %','Temperature %','Recording %','Staff Competency %']
for r in rows_with_header(w,'Week'):
  m=re.match(r'Week (\d+)',str(r['Week'])); n=int(m.group(1))
  comp=(r.get('Completed?') or '').strip()
  if not comp: continue
  we=d(r['Week Ending'])
  if comp=='No':
    out['checks'].append({"module":"medication","level":"weekly","n":n,"submitted_on":we,"by_role":"team_leader","answers":[],"blank":True,"note":"Source audit supplied blank; week could not be verified."}); continue
  ans=[None if r.get(c) is None else ('Met' if float(r[c])>=1 else 'Not met') for c in mcols]
  ans=[a if a else 'N/A' for a in ans]
  out['checks'].append({"module":"medication","level":"weekly","n":n,"submitted_on":we,"by_role":"team_leader","answers":ans,"blank":False,"note":f"Tracker score {round(float(r['Overall Score'])*100)}% ({r.get('RAG')}). Area scored 100% = Met; below 100% = Not met; blank = N/A."})
# ---- IronOak H&S weekly (tracker starts 2 Nov = quarter week 5)
hsq=["Occupancy Confirmed","Carbon Monoxide Alarm Fitted and Operational","All Property Exit Doors Secure and Locks Operational","All Property Windows Secure and Locks Operational","Door Entry System Operational","All External Walkways Clear","External Bin Storage Clean and Tidy","All Internal Passageways Clear","Any Trip Hazards","All Lighting Operational","Hot Water and Heating System Operational","All Cooking Equipment Operational and fit for purpose","Electrical Equipment Operational and fit for purpose","All Plug Sockets in Good Condition","Power Sockets are Not Overloaded","PAT Testing in Date and Visible","Gas Safety Certification Displayed and in Date","Bedroom Furniture in Good Condition and Operational","All Plumbing Toilets/Sinks/Showers Clean and Operational"]
H=wb('hs.xlsx')
for n in range(1,5):
  out['checks'].append({"module":"health_safety","level":"weekly","n":n,"on_hold":"The IronOak weekly tracker for Hall Close starts on 2 Nov 2026; October weeks are not in it."})
for i,name in enumerate(['Week 1 - 2 Nov','Week 2 - 9 Nov','Week 3 - 16 Nov','Week 4 - 23 Nov']):
  ws=H[name]; res={}
  for r in rows_with_header(ws,'Checklist item'): res[r['Checklist item']]=r.get('Auto result')
  ans=[]
  for q in hsq:
    a=res.get(q); rev=(q=='Any Trip Hazards')
    if a=='Pass': ans.append('No' if rev else 'Yes')
    elif a in ('Issue','Review'): ans.append('Yes' if rev else 'No')
    else: ans.append(None)
  if not any(ans): continue
  wk=datetime.date(2026,11,2)+datetime.timedelta(days=7*i)
  out['checks'].append({"module":"health_safety","level":"weekly","n":5+i,"submitted_on":(wk+datetime.timedelta(days=6)).isoformat(),"by_role":"team_leader","answers":ans,"blank":False,"note":"Carbon monoxide alarm left blank on the form. 'Review' answers counted as not met."+(" Source form dated 05 Oct 2026 despite the file name." if i<2 else "")})
# ---- IPC quarterly (Oct 2026 audit, 86.7%)
out['checks'].append({"module":"infection_control","level":"quarterly","n":1,"submitted_on":"2026-10-12","by_role":"service_manager","answers":["Met","Met","Not met","Not met","Met","Met","N/A","Met","Met"],"blank":False,"note":"October 2026 IPC audit by the compliance lead: 86.7% (98 Yes of 113). Surface cleanliness below standard in communal areas, bathrooms, kitchen and bedrooms; deep clean and daily signed checks required. Mapped from the audit's sections onto the app's 9 questions."})
# ---- actions
def A(module,ref,source,finding,action,priority,owner_role,identified,target,st,next_step='',evidence=''):
  out['actions'].append({"module":module,"tracker_ref":ref,"source":source,"finding":finding,"action":action,"priority":priority or 'Medium',"owner_role":owner_role,"identified":identified,"target":target,"status":st,"next_step":next_step,"evidence":evidence})
for r in rows_with_header(wb('fin.xlsx')['Finance Actions'],'Action ID'):
  if not str(r['Action ID']).startswith('HC-'): continue
  A('finance',r['Action ID'],anon(r['Source/Week']),anon(r['Risk / finding']),anon(r['Required action']),r['Priority'],None,d(r['Identified']),d(r['Target date']),status(r['Status']),'Tracker: no owner and no target date set')
# medication: findings rewritten by hand to remove resident and health details
MED={
 'HC-MED-01':('Second signatures missing on medicines during lone working','Check the policy for witnessing medicines when lone working and agree how it is evidenced.'),
 'HC-MED-02':('Repeated missing MAR signatures or codes, including during social leave','Reconcile MAR entries with care notes and hospital records; brief staff on codes.'),
 'HC-MED-03':('Medication storage temperatures not recorded on several days','Review the temperature log for the dates cited and check it daily.'),
 'HC-MED-04':('Allergy information for one resident not shown on the pharmacy blister pack','Check allergy records against packaging and get the pharmacy to correct it.'),
 'HC-MED-05':('A prescribed course reportedly not given for one resident','Urgently establish the facts and get prescriber advice; consider safeguarding and incident reporting.'),
 'HC-MED-06':('Carried-forward and new-pack quantities recorded incorrectly','Reconcile opening balances, stock received and MAR counts.'),
 'HC-MED-07':('Excess stock of one medicine for one resident','Confirm the balance and agree ordering with the pharmacy.'),
 'HC-MED-08':('Medication cupboard untidy; stock misplaced; blister-pack query','Organise and check storage, labels and dosing times with the pharmacy.'),
 'HC-MED-09':('Weekly source audit (26 Oct to 1 Nov) supplied blank','Find the completed original or do a documented retrospective check.'),
 'HC-MED-10':('October monthly audit has several unanswered checks','Complete the outstanding checks using records from the time.'),
 'HC-MED-11':('Missed medicines during a hospital stay; some records incomplete','Cross-check discharge and hospital medicines records with the MAR.'),
 'HC-MED-12':('Self-medication checks inconsistent or not evidenced','Check the self-administration risk assessment and weekly stock checks.')}
def role(o):
  o=(o or '').lower()
  if 'service manager' in o: return 'service_manager'
  if 'deputy' in o: return 'deputy_manager'
  if 'team leader' in o: return 'team_leader'
  return None
for r in rows_with_header(wb('med.xlsx')['Actions'],'Action Ref'):
  ref=str(r['Action Ref']).strip()
  if ref not in MED: continue
  f,a=MED[ref]
  A('medication',ref,anon(r['Source']),f,a,r['Priority'],role(r['Owner']),d(r['Source Date']),d(r.get('Due Date')),status(r['Status']),'Tracker owner: '+str(r['Owner']).strip()+'. No due date set.')
for r in rows_with_header(wb('hs.xlsx')['Issues & Actions'],'Action ID'):
  if not str(r['Action ID']).startswith('HC-'): continue
  A('health_safety',r['Action ID'],r['Week'],anon(r['Issue / observation']),anon(r['Evidence / next action']),r['Priority'],'service_manager',d(r['Identified']),d(r['Target date']),status(r['Status']),'Tracker owner: '+str(r['Owner'])+('. Tracker status: Review' if r['Status']=='Review' else ''))
for f,a in [('Surface cleanliness below the required standard across communal and resident areas','Arrange and oversee a full deep clean; evidence it with signed cleaning records and a management spot check.'),
            ('Cleaning standards not consistently kept up','Daily cleaning allocation and sign-off; manager or deputy spot checks twice a week until standards hold.'),
            ('Foot-operated and labelled waste bins need review','Check all household bins and replace damaged or non-foot-operated ones where the procedure requires.'),
            ('Ongoing infection-control stock monitoring','Keep PPE, liquid soap and paper towel stock up; staff report low stock early.')]:
  A('infection_control','IPC Oct 2026','IPC audit 12 Oct 2026',f,a,'Medium','service_manager','2026-10-12','2026-10-19','Not started','Status not recorded in the audit file')
C=wb('cert.xlsx')
for sheet,first,label in [('FRA Actions','Action ID','Fire risk assessment 18 Aug 2026'),('Legionella Actions','Action ID','Legionella risk assessment')]:
  for r in rows_with_header(C[sheet],first):
    if not str(r[first]).startswith('HC-'): continue
    txt=anon(re.sub(r'^\[[^\]]*\]\s*','',str(r['Action / Required Work'])))
    own=str(r.get('Owner') or '')
    A('fire_property',r[first],label,txt[:220],txt if len(txt)>220 else '',r['Priority'],'service_manager' if 'manager' in own.lower() else None,d(r['Date Raised']),d(r.get('Target Completion')),status(r['Status']),'Tracker owner: '+own.strip())

# ---- QA audits (monthly): October 13 Oct, November 11 Nov; December (Christmas QA) still in progress
out['checks'].append({"module":"qa_audit","level":"monthly_simple","n":1,"submitted_on":"2026-10-13","by_role":"service_manager","answers":[],"blank":False,"note":"October QA audit by the compliance lead (13 Oct 2026)."})
out['checks'].append({"module":"qa_audit","level":"monthly_simple","n":2,"submitted_on":"2026-11-11","by_role":"service_manager","answers":[],"blank":False,"note":"November QA and CQC readiness audit (11 Nov 2026): 161 checks; 11 Great, 51 Good, 45 Needs improvement, 2 Poor, 35 not yet reviewed."})
for r in rows_with_header(wb('qa.xlsx')['Actions Required'],'Action ID'):
  pass
QA=wb('qa.xlsx')['Actions Required']; rows=list(QA.iter_rows(values_only=True))
hi=[i for i,r in enumerate(rows) if r and r[0]=='Action ID'][0]; hdr=rows[hi]
for r in rows[hi+1:]:
  r=dict(zip(hdr,r))
  if r.get('Service')!='Hall Close' or not r.get('Action Required'): continue
  A('qa_audit','',('QA '+str(r['Audit Area'])),anon(r['Action Required'])[:200],'Latest update: '+anon(r.get('Evidence / Outcome'))[:300],r.get('Priority'),'service_manager',d(r.get('Date Identified')),d(r.get('Target Date')),status(r.get('Status')),'Tracker owner: '+str(r.get('Owner') or '').strip())
# ---- modules whose trackers show nothing done this quarter, or that keep no dated log
out['no_records']={"spot_checks":"Last spot check on file: night check, 23 Jan 2026. None in Oct to Dec 2026.","manager_report":"Last monthly manager report on file: May 2026 (sent 28 May). None for Oct to Dec 2026."}
out['on_hold_modules']={"occupancy":"The occupancy tracker does not log when it is updated, so the twice-weekly updates cannot be checked yet.","maintenance":"The maintenance tracker does not log weekly updates (last saved 24 Nov 2026). Repairs are listed below."}
# ---- residents, care records, onboarding (from the occupancy tracker and the 11 Nov QA file review)
occ=[r for r in rows_with_header(wb('occ.xlsx')['Occupancy Tracker'],'Occupancy Ref') if str(r['Occupancy Ref']).startswith('OCC-')]
room2ref={}; out['onboarding']=[]
for i,r in enumerate(occ):
  ref='R%02d'%(i+1); m=re.search(r'Room (\d+)',str(r['Room / Flat'])); room2ref[int(m.group(1))]=ref
  out['onboarding'].append({"ref":ref,"move_in":d(r['Actual Move-In']),"docs":{"Care and support plan":r.get('Care Plan Received?')=='Yes',"Tenancy / licence signed":r.get('Agreement Signed?')=='Yes'},"status":r.get('Onboarding Status'),"sign_off":r.get('Management Sign-Off')})
care={ref:{} for ref in room2ref.values()}
for r in rows_with_header(wb('qa.xlsx')['PWS File Review'],'Person / Initials'):
  ref=room2ref.get(r.get('Room / Flat'))
  if not ref: continue
  for col,key in [('Care / Support Plan','support_plan_review'),('Risk Assessments','risk_assessment_review')]:
    v=(r.get(col) or '').strip()
    if v=='In Date': care[ref][key]={"last_done":"2026-11-11","note":"Confirmed in date at the 11 Nov 2026 QA file review; the actual review date is not in the tracker."}
    elif v: care[ref][key]={"last_done":None,"note":"QA file review 11 Nov 2026: "+v}
for i,r in enumerate(occ):
  ref='R%02d'%(i+1); v=d(r.get('Last Support Review Date'))
  care[ref]['care_act_review']={"last_done":v,"note":"Occupancy tracker: last support review date"}
out['care_records']=care
# ---- staff: supervision and appraisal tracker (South, all services) lists 10 Hall Close staff with no dates entered
out['staff']=[{"ref":"S%02d"%(i+1),"role":"Staff","supervision":None,"training":{}} for i in range(10)]
# ---- maintenance
for r in rows_with_header(wb('mnt.xlsx')['Maintenance Register'],'Reference'):
  if not str(r['Reference']).startswith(('HC-','MT-')): continue
  st=str(r['Status'] or 'Open')
  out['maintenance'].append({"issue":anon(r['Maintenance issue / defect']),"area":r.get('Category') or '',"priority":r['Priority'] or 'Medium',"reported":d(r['Reported date']),"target":d(r.get('Target date')),"who":"Landlord (IronOak) / Esto Care","status":st if st in('Open','Completed') else ('Awaiting contractor' if st=='Awaiting verification' else 'Open'),"note":st})
# ---- fire log and certificates
FC=out['fire_and_certificates']
reg={r['Certificate ID']:r for r in rows_with_header(C['Certificate Register'],'Certificate ID')}
def cert(key,*ids):
  best=None
  for i in ids:
    r=reg[i]; e=d(r['Expiry / Review Due'])
    if e and (best is None or e<best[1]): best=(d(r['Issue / Inspection Date']),e,i)
  FC[key]={"applicable":True,"last_done":best[0],"expires":best[1],"source":"Certificate register "+best[2]}
cert('fire_alarm_service','HC-CERT-002'); cert('fire_risk_assessment','HC-CERT-005','HC-CERT-010'); cert('fire_extinguisher_service','HC-CERT-011')
cert('gas_safety','HC-CERT-003','HC-CERT-004'); cert('eicr','HC-CERT-008'); cert('pat','HC-CERT-007'); cert('epc','HC-CERT-001','HC-CERT-009'); cert('legionella_risk_assessment','HC-CERT-012')
FC['hmo_licence']={"applicable":False}
# weekly fire log (latest file: 15 Dec 2026, HomesCentral Archive/Fire Drill 2026/Weekly)
F=wb('flog.xlsx')
def last(sheet):
  m=None
  for row in F[sheet].iter_rows(values_only=True):
    for v in row:
      if isinstance(v,datetime.datetime) and v.year>=2026 and v.date()<=datetime.date.today(): m=max(m,v) if m else v
  return d(m)
FC['fire_alarm_weekly_test']={"last_done":last('Fire Alarm'),"source":"Hall Close Fire log 15.12.2026"}
FC['emergency_lighting_monthly']={"last_done":last('Emergency Lighting'),"source":"Hall Close Fire log 15.12.2026"}
FC['smoke_co_alarms']={"last_done":last('Carbon Monoxide '),"source":"Hall Close Fire log 15.12.2026 (fire tracker marks CO checks 'needs attention')"}
FC['fire_exit_check']={"last_done":last('Fire Door '),"source":"Hall Close Fire log 15.12.2026 (fire doors)"}
FC['fire_drill']={"last_done":"2026-09-22","source":"Hall Close Fire log 15.12.2026"}
FC['water_temperature_checks']={"last_done":None}
FC['loler_hoist']={"last_done":None}
out['trackers']={
 "finance":"HomesCentral/Audits/CCC/Hall Close/Audits 2026/Finance Audit 2026/New Audit System/Q3/Hall_Close_Finance_Audit_Tracker_Complete.xlsx",
 "medication":"HomesCentral/Audits/CCC/Hall Close/Audits 2026/Medication Audits 2026/New System for Audits/Q4/Hall_Close_Medication_Audits_Automatic_Monthly_Quarterly.xlsx",
 "health_safety":"HomesCentral/Audits/CCC/Hall Close/Audits 2026/Health & Safety 2026/New Audit system/November/Ironoak_Hall_Close_4_Week_Health_Safety_Tracker.xlsx",
 "occupancy":"HomesCentral/Audits/CCC/Hall Close/Audits 2026/Occupancy Tracker/New system audit/Esto_Care_Occupancy_Tracker_Hall_Close.xlsx",
 "maintenance":"South/CCC/Hall Close/Health & Safety Compliance Trackers/11. Fire Brigade Audit/Maintenance Tracker 2026/Esto_Care_Maintenance_2026_Hall_Close_Dashboard.xlsx",
 "fire_property":"South/CCC/Hall Close/Health & Safety Compliance Trackers/Hall_Close_Certification_FRA_Legionella_Separate_Sheets.xlsx",
 "infection_control":"HomesCentral/Audits/CCC/Hall Close/Audits 2026/Infection Control 2026/Hall_Close_Infection_Control_Audit_October_2026.docx"}
json.dump(out,open(sys.argv[1],'w'),indent=1,ensure_ascii=False)
print(len(out['checks']),'checks',len(out['actions']),'actions',len(out['maintenance']),'repairs')
from collections import Counter; print(Counter(a['module'] for a in out['actions']))
