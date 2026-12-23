"""Generate a small public feed, never publish the API token or raw responses."""
import os,json,time,urllib.request
from pathlib import Path
from datetime import datetime,timezone,timedelta

LEAGUES={'PL':'Premier League','PD':'La Liga','BL1':'Bundesliga','SA':'Serie A','FL1':'Ligue 1'}
def dt(s):return datetime.fromisoformat(s.replace('Z','+00:00'))
def iso(t):return t.isoformat(timespec='seconds').replace('+00:00','Z')
def score(m):
    pair=[m['score']['fullTime'][k] for k in ('home','away')]
    return pair if m['status']=='FINISHED' and all(type(x)==int and x>=0 for x in pair) else None

def build(code,matches,now,old):
    form={}
    rows=[]
    for m in sorted(matches,key=lambda x:x['utcDate']):
        t=dt(m['utcDate'])
        teams=[m[k] for k in ('homeTeam','awayTeam')]
        if any(not x.get('id') or not x.get('name') for x in teams): continue
        a,b=[form.setdefault(x['id'],[]) for x in teams]
        goals=score(m)
        if goals and t<now:
            g,h=goals
            a.append(3 if g>h else int(g==h))
            b.append(3 if h>g else int(h==g))
        if not now-timedelta(days=7)<=t<now+timedelta(days=7):continue
        row=dict(id=m['id'],league=LEAGUES[code],start=m['utcDate'],teams=[x['name'] for x in teams],status=m['status'],score=goals)
        prev=old.get(m['id'],{})
        if prev.get('start')==row['start'] and prev.get('teams')==row['teams'] and prev.get('tip') and dt(prev['tip']['at'])<t:
            row['tip']=prev['tip']
        elif m['status']=='TIMED' and now+timedelta(minutes=30)<t<=now+timedelta(hours=36) and min(len(a),len(b))>=5:
            x,y=sum(a[-5:]),sum(b[-5:])
            if abs(x-y)>=5:
                row['tip']=dict(at=iso(now),points=[x,y],pick='1' if x>y else '2')
        if m['status'] in ('POSTPONED','CANCELLED','SUSPENDED','AWARDED'):row.pop('tip',None)
        rows.append(row)
    return rows

def run():
    path=Path('football/feed.json')
    old={x['id']:x for x in json.loads(path.read_text())['matches']} if path.exists() else {}
    rows=[]
    for code in LEAGUES:
        url='https://api.football-data.org/v4/competitions/'+code+'/matches'
        req=urllib.request.Request(url,headers={'X-Auth-Token':os.environ['FOOTBALL_DATA_TOKEN']})
        with urllib.request.urlopen(req,timeout=35) as res:data=json.load(res)
        if data['competition']['code']!=code or not data['matches']:raise ValueError(code+' missing matches')
        rows.extend(build(code,data['matches'],datetime.now(timezone.utc),old))
        time.sleep(2)
    feed=dict(updated=iso(datetime.now(timezone.utc)),matches=sorted(rows,key=lambda x:x['start']))
    path.write_text(json.dumps(feed,ensure_ascii=False,indent=1)+'\n')
if __name__=='__main__':run()
