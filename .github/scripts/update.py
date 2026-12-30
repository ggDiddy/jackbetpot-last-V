"""Generate fixtures and a rolling record of pre-kickoff form picks."""
import json, os, time, urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path

LEAGUES = {'PL':'Premier League','PD':'La Liga','BL1':'Bundesliga','SA':'Serie A',
           'FL1':'Ligue 1','CL':'Champions League'}

def dt(s):
    return datetime.fromisoformat(s.replace('Z','+00:00'))

def iso(t):
    return t.isoformat(timespec='seconds').replace('+00:00','Z')

def score(m):
    if m['status'] != 'FINISHED':
        return None
    s = m['score']
    key = 'regularTime' if s.get('duration','REGULAR') != 'REGULAR' else 'fullTime'
    pair = [(s.get(key) or {}).get(k) for k in ('home','away')]
    return pair if all(type(v) is int and v >= 0 for v in pair) else None

def summary(games):
    last = games[-5:]
    return dict(form=''.join('W' if a>b else 'D' if a==b else 'L' for a,b in last),
                points=sum(3 if a>b else int(a==b) for a,b in last),
                gf=sum(a for a,b in last), ga=sum(b for a,b in last),
                n=len(last), over=sum(a+b>=3 for a,b in last),
                btts=sum(a>0 and b>0 for a,b in last))

def build(code,matches,now,old,extended=False):
    form, rows, meetings = {}, [], {}
    for m in sorted(matches,key=lambda x:x['utcDate']):
        t = dt(m['utcDate'])
        teams = [m[k] for k in ('homeTeam','awayTeam')]
        if any(not x.get('id') or not x.get('name') for x in teams):
            continue
        season = (m.get('season') or {}).get('id')
        a,b = [form.setdefault((season,x['id']),[]) for x in teams]
        key=(season,tuple(sorted(x['id'] for x in teams)))
        previous=meetings.setdefault(key,[])
        goals = score(m) if t < now else None
        prev = old.get(m['id'],{})
        in_window = now-timedelta(days=7)<=t<now+timedelta(days=7)
        if extended or in_window or (prev.get('tip') and now-timedelta(days=90)<=t<now):
            row = dict(id=m['id'],league=LEAGUES[code],start=m['utcDate'],
                       teams=[x['name'] for x in teams],status=m['status'],score=goals,
                       crests=[x.get('crest') for x in teams],stats=[summary(a),summary(b)])
            row['h2h']=previous[-5:][::-1]
            tip = prev.get('tip')
            if (tip and prev['start']==row['start'] and prev['teams']==row['teams']
                    and dt(tip['at'])<t and m['status'] in ('TIMED','IN_PLAY','PAUSED','FINISHED')):
                row['tip']=tip
            elif (m['status']=='TIMED' and now+timedelta(minutes=30)<t<=now+timedelta(hours=36)
                  and min(len(a),len(b))>=5):
                x,y=[s['points'] for s in row['stats']]
                if abs(x-y)>=5:
                    row['tip']=dict(at=iso(now),points=[x,y],pick='1' if x>y else '2')
            if extended or in_window or row.get('tip'):
                rows.append(row)
        if goals:
            previous.append(dict(start=m['utcDate'], teams=[x['name'] for x in teams],score=goals))
            a.append(goals)
            b.append(goals[::-1])
    return rows

def generate(oldfeed, source, now):
    old = {m['id']:m for m in oldfeed.get('history',[])+oldfeed.get('matches',[])}
    # Retain previously completed picks across season changes.
    archive = {k:m for k,m in old.items() if m.get('tip') and m.get('score')
               and now-timedelta(days=90)<=dt(m['start'])<now}
    rows=[]
    for code,matches in source.items():
        for m in matches:
            archive.pop(m['id'],None)
        for row in build(code,matches,now,old):
            if dt(row['start']) >= now-timedelta(days=7):
                rows.append(row)
            if row.get('tip') and row['score']:
                archive[row['id']]=row
    return dict(updated=iso(now),matches=sorted(rows,key=lambda x:x['start']),
                history=sorted(archive.values(),key=lambda x:x['start'],reverse=True))

def run():
    path=Path('football/feed.json')
    old=json.loads(path.read_text()) if path.exists() else {}
    source={}
    for code in LEAGUES:
        url='https://api.football-data.org/v4/competitions/'+code+'/matches'
        req=urllib.request.Request(url,headers={'X-Auth-Token':os.environ['FOOTBALL_DATA_TOKEN']})
        with urllib.request.urlopen(req,timeout=35) as res:
            data=json.load(res)
        if data['competition']['code']!=code or not isinstance(data['matches'],list):
            raise ValueError('Invalid response for '+code)
        if not data['matches'] and any(m['league']==LEAGUES[code] for m in old.get('matches',[])):
            raise ValueError('Unexpected empty response for '+code)
        source[code]=data['matches']
        time.sleep(2)
    feed=generate(old,source,datetime.now(timezone.utc))
    from pages import render
    snapshot=dt(feed['updated'])
    known={m['id']:m for m in feed['matches']+feed['history']}
    extended={code:build(code,source[code],snapshot,known,extended=True) for code in ('PL','CL')}
    render(feed,extended)
    path.write_text(json.dumps(feed,ensure_ascii=False,indent=1)+'\n')

    # P1 is independent of the public feed and its original predictions.
    try:
        import p1
        p1.run(source,snapshot,dt,iso,score)
    except Exception as exc:
        print('::warning::P1 skipped; existing public model continues. '+type(exc).__name__)

if __name__=='__main__':
    run()
