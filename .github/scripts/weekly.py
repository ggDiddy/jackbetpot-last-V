"""Render seven local calendar dates using the same snapshot as Predictions."""
from datetime import timedelta
from html import escape as esc
import json
from pathlib import Path
from predictions import date, stamp, int_string

START='<!-- weekly:start -->'
END='<!-- weekly:end -->'

def fixture(m,now):
    kickoff=date(m['start'])
    status=m['status']
    tip=m.get('tip')
    valid=bool(tip and tip['pick'] in ('1','2') and date(tip['at'])<=now and
               date(tip['at'])<kickoff and status in ('TIMED','IN_PLAY','PAUSED','FINISHED'))
    final=status=='FINISHED' and bool(m.get('score'))
    stats=m['stats']
    state='Scheduled' if status=='TIMED' else status.replace('_',' ').title()
    if status=='SCHEDULED':state='Time provisional'
    if kickoff<=now and status in ('SCHEDULED','TIMED','FINISHED'):state='Awaiting score'
    if final:
        a,b=m['score']
        state='Final '+int_string(a)+'–'+int_string(b)
    if valid:
        label='Pick '+tip['pick']+(' · Home' if tip['pick']=='1' else ' · Away')
        if final:
            result='1' if a>b else '2' if a<b else 'X'
            label+=' · '+('Correct' if tip['pick']==result else 'Missed')
        note='Saved '+stamp(date(tip['at']))+' with '+' vs '.join(map(int_string,tip['points']))+' points (home first).'
    elif status=='TIMED' and kickoff-now>timedelta(hours=36):
        label='Too early'
        note='The 36-hour window opens '+stamp(kickoff-timedelta(hours=36))+'. Form can change before then.'
    else:
        label='No pick'
        note='No qualifying pick was saved at this update. Picks require five games per team, a confirmed start and a gap of at least five points before the cut-off.'
    rows=''
    for team,s in zip(m['teams'],stats):
        form=''.join(f'<b class="r{w}">{w}</b>' for w in s['form'] if w in 'WDL')
        rows+=f'<div class="team92"><strong>{esc(team)}</strong><span class="form92">{form or "—"}</span><span>{int_string(s["points"])} {"pt" if s["points"]==1 else "pts"}</span></div>'
    cols=''
    for key,title in [('n','Games'),('gf','Goals scored'),('ga','Goals conceded'),('points','Form points')]:
        cols+=f'<div><b>{int_string(stats[0][key])}</b><span>{title}</span><b>{int_string(stats[1][key])}</b></div>'
    return valid,f'''<article class="card92 week-card" data-pick="{int(valid)}">
<div class="meta92"><span>{esc(m['league'])} · <time datetime="{kickoff.isoformat()}">{kickoff:%H:%M} EAT</time></span><span>{esc(state)}</span></div>{rows}
<details><summary><span class="label92">{label}</span><span>Compare form</span></summary>
<div class="versus93"><div><b>Home</b><span>Recent form</span><b>Away</b></div>{cols}</div><p>{note}</p></details></article>'''

def report(feed):
    now=date(feed['updated'])
    start=now.date()
    days={start+timedelta(days=i):[] for i in range(7)}
    for m in sorted(feed['matches'],key=lambda m:date(m['start'])):
        day=date(m['start']).date()
        if day in days: days[day].append(fixture(m,now))
    total=sum(map(len,days.values()))
    tips=sum(int(ok) for rows in days.values() for ok,_ in rows)
    weekend=sum(len(rows) for day,rows in days.items() if day.weekday()>=5)
    buttons=sections=''
    for i,(day,rows) in enumerate(days.items()):
        number=len(rows)
        buttons+=f'<button type="button" aria-pressed="false" data-key="{i}" aria-label="{day:%A %d %B}, {number} matches"><span>{day:%a}</span><b>{day:%d}</b><small>{number}</small></button>'
        games=''.join(card for _,card in rows) or '<p class="box">No fixtures listed in the six competitions for this date.</p>'
        sections+=f'<section class="day93" data-day="{i}" data-weekend="{int(day.weekday()>=5)}"><h2>{day:%A, %d %B}<small>{number} {"match" if number==1 else "matches"}</small></h2>{games}</section>\n'
    end=max(days)
    return f'''<div id="week93" data-updated="{now.isoformat()}">
<div class="date93"><h2>{start:%d %b %Y} – {end:%d %b %Y}</h2><p>Updated {now:%d %b, %H:%M} EAT · Scores may be delayed</p></div>
<p id="age92" role="status" hidden></p>
<div id="controls93" hidden>
<div class="switch" role="group" aria-label="Weekly view"><button data-key="all" aria-pressed="true">Week ({total})</button><button data-key="weekend" aria-pressed="false">Weekend ({weekend})</button><button data-key="picks" aria-pressed="false">Picks ({tips})</button></div>
<div class="days93" role="group" aria-label="Select a date">{buttons}</div>
<p class="fine" id="count93" role="status"></p></div>
{sections}</div>'''

def refresh():
    page=Path('weekly-jackpot-predictions/index.html')
    old=page.read_text(encoding='utf-8')
    if old.count(START)!=1 or old.count(END)!=1 or old.index(END)<old.index(START):
        raise ValueError('Invalid weekly markers')
    content=report(json.loads(Path('football/feed.json').read_text(encoding='utf-8')))
    updated=old.split(START)[0]+START+'\n'+content+'\n'+END+old.split(END)[1]
    if updated!=old:
        page.write_text(updated,encoding='utf-8')

if __name__=='__main__':
    refresh()
