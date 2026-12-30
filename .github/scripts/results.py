"""Static match-level audit of recorded picks, using only the existing feed."""
from datetime import timedelta
from html import escape as esc
from pathlib import Path
import p6
import json
from predictions import date, stamp, int_string

START='<!-- results:start -->'
END='<!-- results:end -->'
DAYS=(7,30,90)

def records(feed):
    now=date(feed['updated'])
    merged={m['id']:m for m in feed.get('history',[])+feed['matches']}
    rows=[]
    for m in merged.values():
        tip=m.get('tip')
        if not tip or tip.get('pick') not in ('1','2'):
            continue
        kickoff=date(m['start'])
        saved=date(tip['at'])
        if saved>=kickoff or saved>now or kickoff<now-timedelta(days=90):
            continue
        if m['status'] not in ('TIMED','IN_PLAY','PAUSED','FINISHED'):
            continue
        state='pending'
        score='Awaiting score' if kickoff<=now else 'Scheduled'
        if m['status']=='FINISHED' and kickoff<now and m.get('score'):
            a,b=m['score']
            outcome='1' if a>b else '2' if b>a else 'X'
            state='hit' if outcome==tip['pick'] else 'miss'
            score=int_string(a)+'–'+int_string(b)+' · '+outcome
        rows.append((kickoff,state,score,m))
    return sorted(rows,key=lambda r:r[0],reverse=True)

def accuracy(h,n):
    return f'{(2000*h+n)//(2*n)//10}.{(2000*h+n)//(2*n)%10}%' if n else '—'

def record(row,now):
    kickoff,state,score,m=row
    tip=m['tip']
    pick=tip['pick']
    name=esc(m['teams'][int(pick)-1])
    teams=' v '.join(p6.clubs(m))
    league=esc(m['league'])
    points=' vs '.join(map(int_string,tip['points']))
    status={'hit':'Correct','miss':'Missed','pending':'Pending'}[state]
    days=next(d for d in DAYS if kickoff>=now-timedelta(days=d))
    return f'''<article class="match94" data-state="{state}" data-days="{days}" data-league="{league}">
<div class="line94"><span>{league}</span><b class="{state}">{status}</b></div>
<h3>{teams}</h3><div class="when94">Kick-off · {stamp(kickoff)}</div>
<div class="pair94"><div><small>Saved pick</small>{pick} · {name}</div><div><small>Score · 1X2</small>{score}</div></div>
<details><summary>When was this pick saved?</summary><p>{stamp(date(tip['at']))} · Form points at selection: {points} (home first).</p></details></article>'''

def report(feed):
    now=date(feed['updated'])
    rows=records(feed)
    settled=[r for r in rows if r[1]!='pending']
    pending=[r for r in reversed(rows) if r[1]=='pending']
    hits=sum(r[1]=='hit' for r in settled)
    n=len(settled)
    periods=''
    for d in DAYS:
        group=[r for r in settled if r[0]>=now-timedelta(days=d)]
        correct=sum(r[1]=='hit' for r in group)
        periods+=f'<tr><th scope="row">{d} days</th><td>{correct}</td><td>{len(group)-correct}</td><td>{accuracy(correct,len(group))}</td></tr>'
    leagues=sorted(set(r[3]['league'] for r in rows))
    opts=''.join(f'<option>{esc(l)}</option>' for l in leagues)
    choices=''.join(f'<button type="button" data-window="{d}" aria-pressed="{str(d==90).lower()}">{d} days</button>' for d in DAYS)
    message='No completed picks yet. Accuracy is shown only once a final score is confirmed.' if not n else 'Read the percentage alongside the sample size. A short record can change quickly.'
    return f'''<div id="report94" data-updated="{now.isoformat()}">
<p class="fine stamp94">Updated {stamp(now)} · Nairobi time</p>
<p id="age94" hidden></p>
<div id="filter94" hidden><div class="switch" role="group" aria-label="Rolling period">{choices}</div><select aria-label="Competition"><option value="">All competitions</option>{opts}</select></div>
<section class="score94" aria-live="polite">
<div class="tag" id="period94">Last 90 days · All competitions</div>
<div class="fig94"><strong id="rate94">{accuracy(hits,n)}</strong><span>Match accuracy</span></div>
<div class="meter94" aria-hidden="true"><i></i><i></i></div>
<div class="stats94"><div><b id="total94">{n}</b>Settled</div><div><b id="hit94">{hits}</b>Correct</div><div><b id="miss94">{n-hits}</b>Missed</div></div>
<p class="fine" id="note94">{message}</p></section>
<section class="paper periods94"><h2>Accuracy by period</h2><table><thead><tr><th>Period</th><th>Correct</th><th>Missed</th><th>Accuracy</th></tr></thead><tbody>{periods}</tbody></table>
<p class="fine">Periods overlap. Each ends at the update time above.</p></section>
<section id="charts94" class="paper" hidden><h2>Results over time</h2><p class="fine">Select a bar to see its dates and totals.</p><div id="trend94"></div><p id="bucket94" role="status"></p>
<h2>By competition</h2><div id="leagues94"></div><p class="fine">All competitions in the selected period. Select a row to filter the record.</p></section>
<section id="waiting94"><h2>Awaiting results <span>{len(pending)}</span></h2>
<p class="fine">Upcoming and unresolved matches are excluded from accuracy across all periods.</p>
{''.join(record(r,now) for r in pending)}<p class="empty94" {'hidden' if pending else ''}>No pending picks.</p></section>
<section id="settled94"><h2>Settled picks <span>{n}</span></h2>
<div class="switch" role="group" aria-label="Filter settled matches" hidden><button data-result="all" aria-pressed="true">All</button><button data-result="hit" aria-pressed="false">Correct</button><button data-result="miss" aria-pressed="false">Missed</button></div>
{''.join(record(r,now) for r in settled)}<p class="empty94" {'hidden' if n else ''}>No settled picks in this selection.</p></section></div>'''

def refresh():
    page=Path('football-prediction-results/index.html')
    old=page.read_text(encoding='utf-8')
    if old.count(START)!=1 or old.count(END)!=1 or old.index(END)<old.index(START):
        raise ValueError('Invalid results markers')
    content=report(json.loads(Path('football/feed.json').read_text(encoding='utf-8')))
    updated=old.split(START)[0]+START+'\n'+content+'\n'+END+old.split(END)[1]
    try:
        from p5 import enhance
        updated=enhance(updated,json.loads(Path('football/feed.json').read_text(encoding='utf-8')))
    except Exception as exc:
        print('::warning::P1 results unavailable: '+type(exc).__name__)
        updated=updated.replace(START,START+'\n<p>P1 record temporarily unavailable. The figures below use the five-match form rule only.</p>',1)
    updated=p6.assets(updated)
    if updated!=old:
        page.write_text(updated,encoding='utf-8')

if __name__=='__main__':
    refresh()
