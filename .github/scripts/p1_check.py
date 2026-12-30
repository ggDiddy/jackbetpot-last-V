"""Offline checks. Optional argument: directory containing season subfolders
such as 2526/E0.csv etc. Only the result and scheduling columns are used."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
import csv, json, sys, copy
from p1 import calibration, replay, outcome, metrics, LABELS, run
from update import dt, iso, score, generate

def historical(directory):
    all_pairs=[]
    for season in sorted(directory.iterdir()):
        if not season.is_dir():
            continue
        period=[]
        for code in ('E0','D1','SP1','I1','F1'):
            rows=[]
            with (season/(code+'.csv')).open(encoding='utf-8-sig',newline='') as f:
                for r in csv.DictReader(f):
                    kickoff=datetime.strptime(r['Date']+' '+r['Time'],'%d/%m/%Y %H:%M')
                    rows.append(dict(t=kickoff,home=r['HomeTeam'],away=r['AwayTeam'],
                                     score=[int(r['FTHG']),int(r['FTAG'])]))
            pairs=[(p,outcome(m['score'])) for m,p in replay(rows,datetime.max-timedelta(days=5)) if p]
            print(season.name,code,metrics(pairs))
            period.extend(pairs)
        print(season.name,metrics(period))
        all_pairs.extend(period)
    print('Total',metrics(all_pairs))
    for label in LABELS:
        print(label,'top picks',sum(p['pick']==label for p,y in all_pairs),
              'actual',sum(y==label for p,y in all_pairs),'expected',
              round(sum(p['p'][LABELS.index(label)] for p,y in all_pairs)))
    print('\n'.join(calibration(all_pairs)))
    return all_pairs

def checks():
    now=datetime(2026,1,1,tzinfo=timezone.utc)
    def game(i,h,goals):
        return dict(id=i,utcDate=iso(now+timedelta(hours=h)),season={'id':1},
                    homeTeam={'name':'A','id':1},awayTeam={'name':'B','id':2},
                    status='FINISHED' if goals else 'TIMED',
                    score={'fullTime':dict(home=goals[0],away=goals[1])} if goals else {})
    matches=[game(i,-168*(6-i),[2,0]) for i in range(6)]
    matches+=[game(6,-6,[0,8]),game(7,12,None),game(8,50,None)]
    source={'PL':matches}
    before=copy.deepcopy(source)
    feed=generate({},source,now)
    with TemporaryDirectory() as tmp:
        path=Path(tmp)/'ledger.json'
        read=lambda:json.loads(path.read_text())['records']
        def step(hours=0):
            run(source,now+timedelta(hours=hours),dt,iso,score,path)
        step()
        assert source==before and generate({},source,now)==feed
        assert list(read())==['7']
        first=read()['7']
        assert first['sample']==[6,6] and abs(sum(first['p'])-1)<1e-10
        assert first['pick']=='1' and first['form']=='1'
        matches[0]=game(0,-1008,[0,9])
        step(3)
        assert read()['7']==first
        matches[7]=game(7,12,[1,1])
        step(16)
        assert read()['7']['score']==[1,1] and read()['7']['p']==first['p']
        matches[8]=game(8,55,None)
        step(20)
        assert read()['8']['void']
        path.unlink()
        matches[0]=before['PL'][0]
        matches[6]=game(6,-6,[5,1])
        matches[7]=game(7,12,[0,5])
        rows=[dict(t=dt(m['utcDate']),home=1,away=2,score=score(m)) for m in matches]
        assert list(replay(rows,now+timedelta(hours=16)))[7][1]['p']==first['p']
        assert list(replay(rows,now))[4][1] is None
    print('P1 checks passed')

if __name__=='__main__':
    checks()
    if len(sys.argv)>1:
        historical(Path(sys.argv[1]))
