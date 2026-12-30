"""Public audit of frozen P1 forecasts, separate from the form record."""
from pathlib import Path
import p6
from datetime import timedelta
from html import escape
import json
from predictions import date,stamp
from p3 import markets

NAMES={'PL':'Premier League','SA':'Serie A','PD':'La Liga','BL1':'Bundesliga','FL1':'Ligue 1'}

def collect(doc,now):
    if doc['version']!='P1.0':
        raise ValueError('unsupported P1 ledger')
    rows=[]
    for key,r in doc['records'].items():
        code,season,home,away,start=r['identity']
        t=date(start)
        at=date(r['at'])
        if at>=t or at>now or t>now+timedelta(hours=36) or t<now-timedelta(days=90):
            continue
        p=r['p']
        extra=markets(r)
        if r['pick']!='1X2'[p.index(max(p))]:
            raise ValueError('invalid P1 pick')
        score=r.get('score')
        if not (t<now and type(score)==list and len(score)==2 and all(type(x)==int and x>=0 for x in score)):
            score=None
        void=bool(r.get('void'))
        rows.append(dict(id=key,l=NAMES.get(code,code),t=t.isoformat(),at=at.isoformat(),
                         teams=r['teams'],crests=[f'https://crests.football-data.org/{i}.png' if type(i)==int else None for i in (home,away)],name=' v '.join(r['teams']),p=p,pick=r['pick'],s=None if void else score,
                         v=void,extra=[extra[k] for k in ('BTTS','Over 2.5','1X','X2','12')]))
    return sorted(rows,key=lambda x:x['t'],reverse=True)

def result(r):
    a,b=r['s']
    return '1' if a>b else '2' if b>a else 'X'

def report(feed):
    now=date(feed['updated'])
    doc=json.loads(Path('.github/p1-record.json').read_text(encoding='utf8'))
    rows=collect(doc,now)
    settled=[r for r in rows if r['s']]
    n=len(settled)
    hits=sum(result(r)==r['pick'] for r in settled)
    pending=sum(not r['v'] and not r['s'] for r in rows)
    options=''.join(f'<option>{escape(l)}</option>' for l in sorted(set(r['l'] for r in rows)))
    data=json.dumps(rows,separators=(',',':'),ensure_ascii=False).replace('<',r'\u003c')
    history=[]
    for r in rows[:12]:
        state='Void' if r['v'] else 'Awaiting score'
        if r['s']:
            state='–'.join(map(str,r['s']))+(' · Correct' if result(r)==r['pick'] else ' · Missed')
        history.append(f'<li>{' v '.join(p6.clubs(r))} · {stamp(date(r["t"]))} · {r["pick"]} · {state}</li>')
    return f'''<nav id="p5-nav" aria-label="Prediction method"><a href="#p1" aria-current="true">P1 model</a><a href="#form">Form rule</a></nav>
<section id="p1" data-updated="{now.isoformat()}">
<p class="fine">Updated {stamp(now)} · Nairobi time</p>
<p id="p5-age" hidden>Update over eight hours old. Scores may be delayed.</p>
<div id="p5-controls" hidden>
<div class="switch" aria-label="Kick-off period" role="group"><button data-days="7" aria-pressed="false">7 days</button><button data-days="30" aria-pressed="false">30 days</button><button data-days="90" aria-pressed="true">90 days</button></div>
<div class="p5-selects"><select aria-label="P1 league" id="p5-league"><option value="">All leagues</option>{options}</select>
<select id="p5-market" aria-label="Forecast type"><option>1X2</option><option>BTTS</option><option>Over / Under 2.5</option><option>1X · Home or draw</option><option>X2 · Draw or away</option><option>12 · Either team wins</option></select></div></div>
<div class="p5-score" aria-live="polite">
<div id="p5-label">P1 · 1X2 · Last 90 days</div>
<strong id="p5-rate">{f'{100*hits/n:.1f}%' if n else '—'}</strong> Match accuracy
<div class="p5-grid"><div><b id="p5-total">{n}</b>Settled</div><div><b id="p5-hit">{hits}</b>Correct</div><div><b id="p5-miss">{n-hits}</b>Missed</div></div>
<div id="p5-note">{'Read accuracy alongside the sample size.' if n else 'No confirmed final scores yet.'}</div>
</div>
<p class="fine" id="p5-hold">{pending} pending · {sum(r['v'] for r in rows)} void · Excluded from accuracy</p>
<details id="p5-how"><summary>How we check a forecast</summary>
<p>1X2 uses the most likely outcome saved before kick-off. A draw is X. For the other views, we reconstruct probabilities from the original P1 rates and probabilities. These are derived estimates, not additional picks saved at the time.</p>
<p>For BTTS and goals we test the more likely side. Over 2.5 means three goals or more. For 1X, X2 and 12 we test the named pair against its opposite. At exactly 50% the first side is used. A high hit rate can simply reflect how often an event occurs.</p>
<p>Only confirmed regular-time scores count. Periods use kick-off time, ending at the update above. Pending also includes upcoming forecasts. Void records stay visible but never count. These figures exclude historical simulations and personal cards. A correct match is not a measure of profit or a perfect card.</p></details>
<noscript><h2>Latest P1 fixtures · 1X2</h2><ol>{''.join(history)}</ol><p>Enable JavaScript for filters and the full 90-day record.</p></noscript>
<div id="p5-interactive" hidden><h2>Match record</h2>
<select id="p5-status" aria-label="Filter match record"><option value="all">All matches</option><option value="hit">Correct</option><option value="miss">Missed</option><option value="pending">Pending</option><option value="void">Void</option></select>
<p class="fine" id="p5-caption"></p><div id="p5-list"></div><button id="p5-more" hidden>Show more</button></div>
<script id="p5-data" type="application/json">{data}</script>
<p><a href="/predictions">See upcoming forecasts →</a></p></section>
<h2 id="form">Five-match form rule</h2>'''

def enhance(page,feed):
    content=report(feed)
    if 'id="p5-assets"' not in page:
        page=page.replace('</head>','<link id="p5-assets" rel="stylesheet" href="/football/p5.css"><script defer src="/football/p5.js"></script></head>',1)
    page=page.replace('How accuracy is calculated','How form accuracy is calculated')
    page=page.replace('Check saved picks against final scores, including draws and missed predictions.', 'Compare the P1 model and the five-match form rule in separate records. Check every confirmed result, including misses.')
    return page.replace('<!-- results:start -->','<!-- results:start -->\n'+content,1)
