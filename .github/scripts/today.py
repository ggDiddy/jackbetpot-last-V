"""Generate the Nairobi match-day report from the existing snapshot only."""
from html import escape as esc
from datetime import timedelta
import json
from pathlib import Path
from predictions import date, stamp, int_string

START='<!-- today:start -->'
END='<!-- today:end -->'

def card(m,now):
    kickoff=date(m['start'])
    tip=m.get('tip')
    status=m['status']
    final=status=='FINISHED' and bool(m.get('score'))
    valid=bool(tip and tip['pick'] in ('1','2') and date(tip['at'])<kickoff
               and date(tip['at'])<=now and status in ('TIMED','IN_PLAY','PAUSED','FINISHED'))
    stats=m['stats']
    pts=tip['points'] if valid else [s['points'] for s in stats]
    x,y=map(int_string,pts)
    gap=abs(pts[0]-pts[1])
    teams=list(map(esc,m['teams']))
    score=''
    if final:
        a,b=m['score']
        score=int_string(a)+'–'+int_string(b)
        state='Final '+score
    elif status in ('TIMED','SCHEDULED'):
        state='Scheduled' if kickoff>now else 'Awaiting score'
    else:
        state=status.replace('_',' ').title()
    if valid:
        pick=tip['pick']
        label=pick+' · '+('Home' if pick=='1' else 'Away')
        note=f'At the time of the pick, {teams[int(pick)-1]} led by {gap} points ({x} vs {y}, home first). The minimum gap is 5. Saved {stamp(date(tip["at"]))}.'
        if final:
            result='1' if a>b else '2' if a<b else 'X'
            label+=' · '+('Correct' if pick==result else 'Missed')
    else:
        label='No pick'
        if status not in ('TIMED','SCHEDULED','IN_PLAY','PAUSED','FINISHED'):
            note='This fixture has no eligible confirmed start or result.'
        elif status=='SCHEDULED':
            note='The kick-off time is provisional.'
        elif min(s['n'] for s in stats)<5:
            note='At least one team has fewer than five completed matches in this competition this season.'
        elif gap<5:
            note=f'The form gap is {gap} {"point" if gap==1 else "points"}. The rule requires at least 5.'
        elif kickoff<=now+timedelta(minutes=30):
            note='No pick was recorded before the cut-off. None is added retrospectively.'
        else:
            note='No pick is recorded in this update. A points gap alone is not a published pick.'
    rows=''
    for i,s in enumerate(stats):
        form=''.join(f'<b class="r{w}">{w}</b>' for w in s['form'] if w in 'WDL')
        rows+=f'<div class="team92"><strong>{teams[i]}</strong><span class="form92">{form or "—"}</span><span>{int_string(s["points"])} {"pt" if s["points"]==1 else "pts"}</span></div>'
    return f'''<article class="card92" data-pick="{int(valid)}">
<div class="meta92"><span>{esc(m["league"])} · <time datetime="{kickoff.isoformat()}">{kickoff:%H:%M} EAT</time></span><span>{esc(state)}</span></div>
{rows}
<details><summary><span class="label92">{label}</span><span>Why{" this" if valid else " no"} pick?</span></summary>
<p>{note}</p><p>Rows show the latest pre-match form in the feed, oldest first. W = win, D = draw, L = loss. The saved points can differ if a result changes.</p></details></article>'''

def report(feed):
    now=date(feed['updated'])
    games=[m for m in sorted(feed['matches'],key=lambda m:date(m['start'])) if date(m['start']).date()==now.date()]
    cards=[card(m,now) for m in games]
    total=len(cards)
    n=sum('data-pick="1"' in c for c in cards)
    done=sum(1 for m in games if m['status']=='FINISHED' and m.get('score'))
    empty='<div class="box"><h2>No fixtures for this date</h2><p>None of the six competitions has a listed match on this Nairobi date. <a href="/predictions">See the weekly schedule →</a></p></div>'
    return f'''<section id="day92" data-updated="{now.isoformat()}">
<div class="date92"><h2>{now:%A, %d %B %Y}</h2><p>Updated {now:%H:%M} EAT · Scores may be delayed</p></div>
<p id="age92" role="status" hidden></p>
<div class="totals92"><div><b>{total}</b>Matches</div><div><b>{n}</b>Saved picks</div><div><b>{done}</b>Final scores</div></div>
<div class="switch" hidden role="group" aria-label="Filter fixtures"><button aria-pressed="true" data-filter="all">All matches</button><button aria-pressed="false" data-filter="1">Picks ({n})</button><button aria-pressed="false" data-filter="0">No pick ({total-n})</button></div>
<p id="none92" hidden role="status"></p>
{''.join(cards) or empty}
</section>'''

def refresh():
    page=Path('jackpot-predictions-today/index.html')
    old=page.read_text(encoding='utf-8')
    if old.count(START)!=1 or old.count(END)!=1 or old.index(END)<old.index(START):
        raise ValueError('Missing or invalid today markers')
    content=report(json.loads(Path('football/feed.json').read_text(encoding='utf-8')))
    updated=old.split(START)[0]+START+'\n'+content+'\n'+END+old.split(END)[1]
    if updated!=old:
        page.write_text(updated,encoding='utf-8')

if __name__=='__main__':
    refresh()
