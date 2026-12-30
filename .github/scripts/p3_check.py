"""Offline evaluation: python3 .github/scripts/p3_check.py path/to/seasons
Use the 2425 and 2526 directories described in .github/P1.md."""
from datetime import datetime,timedelta
from pathlib import Path
import csv,sys
from p1 import replay
from p3 import markets

def truth(x,y):
    return {'BTTS':x>0 and y>0,'Over 2.5':x+y>=3,'1X':x>=y,'X2':x<=y,'12':x!=y}

def evaluate(path):
    with path.open(encoding='utf-8-sig',newline='') as f:
        rows=[dict(t=datetime.strptime(r['Date']+' '+r['Time'],'%d/%m/%Y %H:%M'),home=r['HomeTeam'],away=r['AwayTeam'],score=(int(r['FTHG']),int(r['FTAG']))) for r in csv.DictReader(f)]
    rows.sort(key=lambda m:m['t'])
    j=0
    hits=dict.fromkeys(truth(0,0),0)
    for m,p in replay(rows,datetime.max-timedelta(days=5)):
        if not p:
            continue
        while j<len(rows) and rows[j]['t']<=m['t']-timedelta(hours=40):
            for k,y in truth(*rows[j]['score']).items():
                hits[k]+=y
            j+=1
        values=markets(p)
        assert abs(sum(values[k] for k in ('1X','X2','12'))-2)<1e-6
        yield values,truth(*m['score']),{k:v/j for k,v in hits.items()}

def report(rows):
    n=len(rows)
    print(n,'fixtures. Columns: event, mean estimate, observed, P1 Brier, rolling league Brier, classification accuracy at 50%')
    for k in truth(0,0):
        forecasts=[(p[k],y[k],b[k]) for p,y,b in rows]
        print(k,*(round(sum(col)/n,5) for col in zip(*[(p,y,(p-y)**2,(b-y)**2,(p>=.5)==y) for p,y,b in forecasts])))

if __name__=='__main__':
    all_rows=[]
    for season in ('2425','2526'):
        rows=[row for code in ('E0','D1','SP1','I1','F1') for row in evaluate(Path(sys.argv[1])/season/(code+'.csv'))]
        print(season)
        report(rows)
        all_rows.extend(rows)
    report(all_rows)
