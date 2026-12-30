"""Refresh the marked schedule only. Run after update.py from repository root."""
from datetime import datetime, timedelta, timezone
from html import escape
import json
from pathlib import Path
import p6

EAT = timezone(timedelta(hours=3))
START = '<!-- schedule:start -->'
END = '<!-- schedule:end -->'

def date(value):
    dt = datetime.fromisoformat(value.replace('Z', '+00:00'))
    if dt.tzinfo is None:
        raise ValueError('Missing timezone')
    return dt.astimezone(EAT)

def stamp(dt):
    return f'<time datetime="{dt.isoformat()}">{dt:%d %b %Y · %H:%M} EAT</time>'

def fixture(m, finished):
    kickoff = date(m['start'])
    home, away = p6.clubs(m)
    score = ' v ' if not finished else ' ' + '–'.join(map(int_string, m['score'])) + ' '
    lines = [f'<li><small>{escape(m["league"])} · {kickoff:%H:%M} EAT</small>',
             f'<strong>{home}{score}{away}</strong>']
    tip = m.get('tip')
    if tip and tip['pick'] in ('1','2') and date(tip['at']) < kickoff:
        x, y = map(int_string, tip['points'])
        label = 'Saved pick '+tip['pick']
        if finished:
            a,b = m['score']
            outcome = '1' if a>b else '2' if a<b else 'X'
            label += ' · '+('Correct' if outcome == tip['pick'] else 'Missed')
        lines.append(f'<span>{label} · {x} vs {y} pts</span><small>Recorded {stamp(date(tip["at"]))}</small>')
    return ''.join(lines)+'</li>'

def int_string(n):
    if type(n) is not int or n < 0:
        raise ValueError('Invalid score')
    return str(n)

def group(rows, finished=False):
    chunks=[]
    last=None
    for m in rows:
        day=date(m['start']).date()
        if day != last:
            if last:
                chunks.append('</ul>')
            chunks.append(f'<h3>{day:%A, %d %B %Y}</h3><ul>')
            last=day
        chunks.append(fixture(m,finished))
    if last:
        chunks.append('</ul>')
    return '\n'.join(chunks)

def schedule(feed):
    now=date(feed['updated'])
    games=sorted(feed['matches'],key=lambda m:date(m['start']))
    upcoming=[m for m in games if now<date(m['start'])<now+timedelta(days=7) and m['status'] in ('TIMED','SCHEDULED')]
    results=[m for m in reversed(games) if m['status']=='FINISHED' and m.get('score') and now-timedelta(days=7)<=date(m['start'])<now]
    return f'''<details id="snapshot91" open>
<summary>Weekly fixtures &amp; final scores <small>Saved {stamp(now)}</small></summary>
<p>Seven days either side of the update above. Times are local to Nairobi. This snapshot may miss later changes. Only qualifying matches have a saved form pick.</p>
<h2>Upcoming fixtures ({len(upcoming)})</h2>
{group(upcoming) or '<p>No upcoming fixtures listed in this snapshot.</p>'}
<details><summary>Recent final scores ({len(results)})</summary>
{group(results,True) or '<p>No confirmed scores in this snapshot.</p>'}
</details>
<p>Match data from <a href="https://www.football-data.org/">football-data.org</a>. Picks are calculated by JackBetPot.</p>
</details>'''

def refresh():
    page=Path('predictions.html')
    old=page.read_text(encoding='utf-8')
    if old.count(START)!=1 or old.count(END)!=1 or old.index(END)<old.index(START):
        raise ValueError('Invalid schedule markers')
    content=schedule(json.loads(Path('football/feed.json').read_text(encoding='utf-8')))
    updated=old.split(START)[0]+START+'\n'+content+'\n'+END+old.split(END)[1]
    try:
        from p2 import enhance
        updated=enhance(updated,json.loads(Path('football/feed.json').read_text(encoding='utf-8')))
    except Exception as exc:
        print('::warning::P2 panel unavailable: '+type(exc).__name__)
    updated=p6.assets(updated)
    if updated!=old:
        page.write_text(updated,encoding='utf-8')

if __name__=='__main__':
    refresh()
