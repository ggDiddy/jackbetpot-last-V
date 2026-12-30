"""Experimental P1. No network calls. Do not mix with the public pick ledger."""
from collections import defaultdict
from datetime import timedelta
from math import exp, log
from pathlib import Path
import json, os

VERSION = 'P1.0'
LABELS = '1X2'
CODES = ('PL','BL1','PD','SA','FL1')
# A domestic league prior; CL is excluded because its schedule and opponents differ.
def poisson(rate):
    p=[exp(-rate)]
    for k in range(1,21):
        p.append(p[-1]*rate/k)
    return p

def predict(home,away,totals):
    # Team records: (goals for, goals against, home flag), oldest first.
    if min(len(home),len(away)) < 5:
        return None
    h,a,n=totals
    mu=[(h+15)/(n+10),(a+12)/(n+10)]
    def strength(games,venue,field):
        # Shrink team totals towards league rates; give extra weight to
        # recent games and to the relevant venue, without discarding other games.
        scored=expected=8.0
        for age,(gf,ga,is_home) in enumerate(reversed(games)):
            weight=(1 if venue==is_home else .55) * (.5**(age/12))
            scored+=weight*(gf,ga)[field]
            expected+=weight*mu[int(not is_home)^field]
        return scored/expected
    rates=[]
    for i,(attack,defence) in enumerate(((home,away),(away,home))):
        rate=mu[i]*strength(attack,i==0,0)*strength(defence,i==1,1)
        rates.append(max(.15,min(5.,rate)))
    ph,pa=map(poisson,rates)
    p=[0.,0.,0.]
    for x,u in enumerate(ph):
        for y,v in enumerate(pa):
            p[1+(y>x)-(x>y)]+=u*v
    p=[v/sum(p) for v in p]
    def points(games):
        return sum(3 if x>y else int(x==y) for x,y,_ in games[-5:])
    gap=points(home)-points(away)
    return dict(p=p,goals=rates,pick=LABELS[p.index(max(p))],
                form=('1' if gap>0 else '2') if abs(gap)>=5 else None,
                baseline=[(v+prior)/(n+20) for v,prior in zip(totals.outcomes,(9,5,6))],
                sample=[len(home),len(away)])

class Totals:
    def __init__(self):
        self.home=self.away=self.n=0
        self.outcomes=[0,0,0]
    def __iter__(self):
        return iter((self.home,self.away,self.n))
    def add(self,x,y):
        self.home+=x
        self.away+=y
        self.n+=1
        self.outcomes[1+(y>x)-(x>y)]+=1

def replay(rows,now):
    # Independent per league and season. Freeze inputs 36h before kick-off.
    # Allow another four hours for each past match to finish and be reported.
    ordered=sorted(rows,key=lambda m:m['t'])
    teams=defaultdict(list)
    totals=Totals()
    j=0
    for m in ordered:
        if m['t']>now+timedelta(hours=36):
            break
        while j<len(ordered) and ordered[j]['t']<=m['t']-timedelta(hours=40):
            past=ordered[j]
            j+=1
            if past.get('score') is None:
                continue
            x,y=past['score']
            teams[past['home']].append((x,y,True))
            teams[past['away']].append((y,x,False))
            totals.add(x,y)
        yield m,predict(teams[m['home']],teams[m['away']],totals)

def metrics(pairs):
    n=len(pairs)
    if not n:
        return 'No eligible matches'
    def accuracy(rows,key):
        return sum(d[key]==result for d,result in rows)/len(rows)
    def loss(key):
        return -sum(log(d[key][LABELS.index(y)]) for d,y in pairs)/n
    subset=[r for r in pairs if r[0]['form']]
    text=(f"{n} games | P1 {accuracy(pairs,'pick'):.1%} | home {sum(y=='1' for _,y in pairs)/n:.1%}"
          f" | log loss P1 {loss('p'):.4f} / league {loss('baseline'):.4f}")
    if subset:
        text+=f" | same {len(subset)}: P1 {accuracy(subset,'pick'):.1%}, form {accuracy(subset,'form'):.1%}"
    return text

def calibration(pairs):
    lines=['### Draw calibration · X','']
    if not pairs:
        return lines+['No results yet. Pending fixtures are excluded.']
    n=len(pairs)
    expected=sum(d['p'][1] for d,_ in pairs)
    actual=sum(y=='X' for _,y in pairs)
    top=sum(d['pick']=='X' for d,_ in pairs)
    brier=sum((d['p'][1]-(y=='X'))**2 for d,y in pairs)/n
    ref=sum((d['baseline'][1]-(y=='X'))**2 for d,y in pairs)/n
    lines+=[f'{n} matches · expected draws {expected:.1f} · observed {actual} · draw ranked first {top}',
            f'Draw Brier score: {brier:.4f} / league {ref:.4f} (lower is better).','',
            '| Draw estimate | Games | Mean forecast | Observed |',
            '|---|---:|---:|---:|']
    for lo,hi,label in [(0,.2,'Below 20%'),(.20,.25,'20 to under 25%'),(.25,.30,'25 to under 30%'),(.30,1.01,'30% or higher')]:
        group=[(d,y) for d,y in pairs if lo<=d['p'][1]<hi]
        if group:
            size=len(group)
            lines.append(f"| {label} | {size} | {sum(d['p'][1] for d,y in group)/size:.1%} | {sum(y=='X' for d,y in group)/size:.1%} |")
    return lines+['','Small groups are noisy. A draw can be plausible without being the most likely outcome.','']

def outcome(score):
    x,y=score
    return LABELS[1+(y>x)-(x>y)]

def run(source,now,dt,iso,score,path=Path('.github/p1-record.json')):
    import copy
    doc=json.loads(path.read_text()) if path.exists() else {'version':VERSION,'records':{}}
    if doc['version']!=VERSION:
        raise ValueError('P1 version mismatch. Archive before changing versions.')
    records=copy.deepcopy(doc['records'])
    report=['## P1 · experimental 1X2 · no change to public picks','',
            'Order: 1 / X / 2. Historical replay uses a 40h gap. Lower log loss is better.','']
    history=[]
    for code in CODES:
        seasons=defaultdict(list)
        for raw in source.get(code,[]):
            season=(raw.get('season') or {}).get('id')
            a,b=raw['homeTeam'],raw['awayTeam']
            if not season or not a.get('id') or not b.get('id'):
                continue
            t=dt(raw['utcDate'])
            seasons[season].append(dict(id=raw['id'],t=t,home=a['id'],away=b['id'],
                teams=[a['name'],b['name']],status=raw['status'],score=score(raw) if t<now else None))
        league=[]
        for season,rows in seasons.items():
            for m,pred in replay(rows,now):
                if pred and m['score'] is not None:
                    league.append((pred,outcome(m['score'])))
                key=str(m['id'])
                identity=[code,season,m['home'],m['away'],iso(m['t'])]
                saved=records.get(key)
                if saved and (saved['identity']!=identity or m['status'] in ('POSTPONED','CANCELLED','SUSPENDED','AWARDED')):
                    saved['void']=True
                    continue
                if saved:
                    if not saved.get('void'):
                        saved['score']=m['score']
                elif pred and m['status']=='TIMED' and now+timedelta(minutes=30)<m['t']<=now+timedelta(hours=36):
                    records[key]=dict(identity=identity,teams=m['teams'],at=iso(now),score=None,**pred)
        history.extend(league)
        report.append('- '+code+' · '+metrics(league))
    settled=[(r,outcome(r['score'])) for r in records.values() if not r.get('void') and r['score'] is not None]
    report+=['','**Historical replay** '+metrics(history),'']+calibration(history)
    report+=['','**Recorded before kick-off** '+metrics(settled),'']+calibration(settled)
    pending=[r for r in records.values() if not r.get('void') and r.get('score') is None]
    report+=['### Upcoming shadow forecasts (UTC)','',f'{len(pending)} awaiting scores · {len(records)-len(pending)-len(settled)} void','']
    if not any(dt(r['identity'][-1])>now for r in pending):
        report.append('No upcoming forecasts in the current 36-hour window.')
    for r in sorted(records.values(),key=lambda r:r['identity'][-1]):
        if not r.get('void') and dt(r['identity'][-1])>now:
            report.append('- '+r['identity'][-1]+' · '+' v '.join(r['teams'])+' · '+' / '.join(f'{v:.1%}' for v in r['p']))
    text='\n'.join(report)+'\n'
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a',encoding='utf8') as f:
            f.write(text)
    print(text)
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(dict(version=VERSION,records=records),indent=1,sort_keys=True,allow_nan=False)+'\n')
    tmp.replace(path)
