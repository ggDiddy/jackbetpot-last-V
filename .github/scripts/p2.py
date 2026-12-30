"""Static presentation only. P1 and form picks have separate records."""
from pathlib import Path
import p6
from html import escape as esc
from datetime import datetime, timedelta, timezone
import json, math
from p3 import panel as market_panel

EAT=timezone(timedelta(hours=3))
LEAGUES={'PL':'Premier League','PD':'La Liga','SA':'Serie A','FL1':'Ligue 1','BL1':'Bundesliga'}
def date(value):
    t=datetime.fromisoformat(value.replace('Z','+00:00'))
    if t.tzinfo is None:
        raise ValueError('Missing timezone')
    return t.astimezone(EAT)

def stamp(t):
    return f'<time datetime="{t.isoformat()}">{t:%d %b · %H:%M} EAT</time>'

def percentages(probs):
    # Largest remainders keep the visible total at exactly 100.0%.
    scaled=[1000*x/sum(probs) for x in probs]
    parts=[int(x) for x in scaled]
    for i in sorted(range(3),key=lambda j:scaled[j]-parts[j],reverse=True)[:1000-sum(parts)]:
        parts[i]+=1
    return [f'{v/10:.1f}%' for v in parts]

def form(stats):
    seq=stats.get('form','')
    if not seq or any(x not in 'WDL' for x in seq):
        return ''
    return '<span class="pf-form">'+''.join(f'<b class="pf-{c}">{c}</b>' for c in seq)+'</span>'

def card(m,r,t):
    names=list(map(esc,m['teams']))
    p=r['p']
    pick=p.index(max(p))
    pct=percentages(p)
    title=[names[0]+' win','Draw',names[1]+' win'][pick]
    stats=m['stats']
    clubs=''.join(f'<div><small>{side}</small><strong>{name}</strong>{form(s)}</div>' for side,name,s in zip(('Home','Away'),p6.clubs(m),stats))
    bars=''.join(f'<div class="pf-cell{" pf-top" if i==pick else ""}"><span>{label}</span><b>{pct[i]}</b><i style="width:{pct[i]}"></i></div>' for i,label in enumerate(('1 · Home','X · Draw','2 · Away')))
    rows=''
    for label,values in [('Model goals', [f'{x:.2f}' for x in r['goals']]),('Season games used',r['sample']),('Form points',[s['points'] for s in stats]),('Goals scored',[s['gf'] for s in stats]),('Goals conceded',[s['ga'] for s in stats])]:
        rows+=f'<div><b>{values[0]}</b><span>{label}</span><b>{values[1]}</b></div>'
    diff=abs(r['goals'][0]-r['goals'][1])
    reason=(f'The model gives {names[int(r["goals"][1]>r["goals"][0])]} a scoring advantage of {diff:.2f} goals.' if diff>=.01 else 'The teams have almost identical scoring estimates.')
    gap=sorted(p)[-1]-sorted(p)[-2]
    note='The two leading outcomes are less than five percentage points apart.' if gap<.05 else f'The other two outcomes together account for {(1-max(p))*100:.1f}%.'
    return f'''<article class="pf-match" data-match="{int(m['id'])}" data-start="{t.isoformat()}" data-league="{esc(m['league'])}">
<div class="pf-meta"><span>{esc(m['league'])}</span>{stamp(t)}</div>
<div class="pf-teams">{clubs}</div>
<div class="pf-bars">{bars}</div>
<div class="pf-lead">Most likely <strong>{'1X2'[pick]} · {title}</strong></div>
<details><summary>Why this forecast?</summary><p>{reason} {note}</p>
<div class="pf-stats"><div><b>Home</b><span>Comparison</span><b>Away</b></div>{rows}</div>
<p>Model goals are scoring estimates, not shot-based xG. The last three rows show the latest five league games at this page update. Form runs oldest to newest. W = win, D = draw, L = loss.</p>
<p>Forecast saved {stamp(date(r['at']))}. Later results can change the form shown above.</p></details>
{market_panel(r)}</article>'''

def render(feed,ledger):
    now=date(feed['updated'])
    cards=[]
    if ledger['version']!='P1.0':
        raise ValueError('Unknown model version')
    for m in sorted(feed['matches'],key=lambda x:x['start']):
        r=ledger['records'].get(str(m['id']))
        if not r or r.get('void') or r.get('score') is not None or m['status']!='TIMED':
            continue
        t=date(m['start'])
        if not now<t<=now+timedelta(hours=36) or r['teams']!=m['teams'] or date(r['identity'][-1])!=t or LEAGUES.get(r['identity'][0])!=m['league']:
            continue
        if not t-timedelta(hours=36,seconds=1)<=date(r['at'])<=now or date(r['at'])>=t-timedelta(minutes=30):
            continue
        p=r['p']
        if len(p)!=3 or not all(math.isfinite(x) and 0<=x<=1 for x in p) or abs(sum(p)-1)>1e-6 or '1X2'[p.index(max(p))]!=r['pick']:
            continue
        cards.append(card(m,r,t))
    body='\n'.join(cards)
    return f'''<section id="pf" data-updated="{now.isoformat()}">
<details id="jackpot-builder">
<summary>Jackpot Builder <span>13 · 15 · 17 matches</span></summary>
<p>Paste your own fixture list, check the team order and mark your 1X2 picks. Only fixtures in our feed can be matched. This is not an official operator card.</p>
<noscript>Enable JavaScript to build a card, or <a href="/kenya-jackpot-predictions/#sheet">print a blank sheet</a>.</noscript>
<div id="jb4-ui" hidden>
<div class="jb4-pair"><label>Card size<select id="jb4-size"><option>13</option><option>15</option><option>17</option></select></label>
<label>Kick-off time<select id="jb4-zone"><option value="3">Nairobi · EAT</option><option value="1">Lagos · WAT</option><option value="0">UTC</option></select></label></div>
<details id="jb4-entry" open><summary>Paste a list</summary>
<label for="jb4-input">One fixture per line, home team first</label>
<textarea id="jb4-input" maxlength="4000" rows="4" placeholder="1. Fulham vs Arsenal&#10;2. Chelsea - Brentford"></textarea>
<p>Use v, vs, a spaced dash or a tab between teams. Use a single dash for a missing fixture. Numbered rows stay in their original positions. Leave out odds, stakes and personal information.</p>
<div class="jb4-actions"><button id="jb4-import" type="button">Match fixtures</button><button type="button" id="jb4-example">Try sample</button></div></details>
<p id="jb4-error" role="alert"></p>
<p id="jb4-feed" role="status">Loading fixtures…</p>
<div class="jb4-actions"><button type="button" id="jb4-refresh">Refresh scores</button><button type="button" id="jb4-clear">Clear card</button></div>
<p>1 = home win · X = draw · 2 = away win. Your choices are separate from P1. Only completed scores count. A pick entered after kick-off is a personal note, not a verified forecast.</p>
<p id="jb4-store">One card is saved automatically in this browser on this device.</p>
<div id="jb4-count" role="status"></div>
<div id="jb4-rows"></div>
<p>Scores may be delayed. No operator settlement is inferred. If a fixture leaves our feed before you check, its result may be unavailable.</p>
</div></details>
<div class="pf-heading"><h2>1X2 forecasts</h2><span>P1 · Experimental</span></div>
<p class="pf-date">Updated {stamp(now)} · <a href="#pf-method">Method</a></p>
<div class="pf-controls" hidden>
<div class="pf-tabs" role="group" aria-label="Forecast dates"><button data-day="all" aria-pressed="true">Next 36h</button><button data-day="0" aria-pressed="false">Today</button><button data-day="1" aria-pressed="false">Tomorrow</button></div>
<div class="pf-filters"><select aria-label="League" id="pf-league"><option value="">All leagues</option></select><select id="pf-zone" aria-label="Time zone"><option value="3">Nairobi · EAT</option><option value="1">Lagos · WAT</option><option value="0">UTC</option></select></div></div>
<p role="status" id="pf-note">{len(cards)} forecasts at this update. Check the kick-off dates.</p>
<div id="pf-cards">{body}</div>
<button id="pf-more" hidden>Show all forecasts</button>
<details id="pf-method"><summary>How P1 works and how it was tested</summary>
<p>We estimate scoring rates from each team’s attack and defence relative to its league. Recent games and the relevant venue carry more weight. A Poisson model converts the two scoring rates into home, draw and away probabilities. The largest percentage can be below 50%.</p>
<p>P1 uses at least five completed matches per team from the same domestic league season. It excludes injuries, line-ups and odds. A forecast is saved between 36 hours and 30 minutes before kick-off. Rescheduled matches may be excluded. Data from <a href="https://www.football-data.org/">football-data.org</a>.</p>
<p id="pf-test"><strong>Historical test · 3,023 matches</strong></p>
<p>We replayed the 2024/25 and 2025/26 seasons in England, Spain, Germany, Italy and France using <a href="https://www.football-data.co.uk/">Football-Data.co.uk</a> league results. Each forecast used games starting at least 40 hours earlier, with five completed matches per team required.</p>
<p>We compared model probabilities with how often each event had occurred in that league earlier in the season. A lower Brier score means smaller probability errors. These retrospective results are separate from forecasts published before kick-off.</p>
<div class="pf-stats"><div><b>P1</b><span>Brier score</span><b>League</b></div>
<div><b>0.2497</b><span>BTTS Yes</span><b>0.2479</b></div>
<div><b>0.2482</b><span>Over 2.5</span><b>0.2484</b></div>
<div><b>0.1964</b><span>1X</span><b>0.2191</b></div>
<div><b>0.2204</b><span>X2</span><b>0.2466</b></div>
<div><b>0.1877</b><span>12</span><b>0.1898</b></div></div>
<p>1X and X2 had lower errors in both seasons. Over 2.5 had lower error only in 2024/25. For the 12 outcome the model always favoured a decisive result, so the high frequency of non-draws alone is no evidence of skill.</p>
<p>The fixtures and results below use the separate five-match form rule. The <a href="/football-prediction-results/#form">form record</a> does not measure P1. Neither method guarantees a result.</p></details>
<p class="pf-links"><a href="/football-prediction-results/#p1">P1 results &amp; accuracy</a> · <a href="/weekly-jackpot-predictions/">Weekly fixtures</a> · <a href="/kenya">Kenya checker</a> · <a href="/nigeria/">Lagos planner</a></p></section>'''

def enhance(page,feed):
    path=Path('.github/p1-record.json')
    if not path.exists():
        return page
    html=render(feed,json.loads(path.read_text(encoding='utf8')))
    if 'id="pf-assets"' not in page:
        page=page.replace('</head>','<link id="pf-assets" rel="stylesheet" href="/football/p2.css"><script defer src="/football/p2.js"></script></head>',1)
    if 'id="pm-assets"' not in page:
        page=page.replace('</head>','<link id="pm-assets" rel="stylesheet" href="/football/p3.css"><script defer src="/football/p3.js"></script></head>',1)
    if 'id="jb4-assets"' not in page:
        page=page.replace('</head>','<link id="jb4-assets" rel="stylesheet" href="/football/p4.css"><script defer src="/football/p4.js"></script></head>',1)
    nav='<nav class="jb-links" aria-label="Football guides">'
    if nav in page.split('<!-- schedule:start -->')[0]:
        left,tail=page.split(nav,1)
        links,right=tail.split('</nav>',1)
        page=(left+right).replace('<!-- schedule:end -->','<!-- schedule:end -->\n'+nav+links+'</nav>',1)
    page=page.replace('Check free football jackpot predictions, fixtures and final scores. Kick-off times are shown in Nairobi time (EAT).','Compare home, draw and away probabilities before kick-off. Explore the form behind each forecast.')
    page=page.replace('href="#method">How picks work','href="#pf-method">How P1 works')
    page=page.replace('How are football jackpot predictions calculated?','How are the separate form picks calculated?')
    page=page.replace('Check free football jackpot predictions, weekly fixtures and recent scores in Nairobi time. See when each form pick was saved and check your 1X2 results.', 'Compare football jackpot predictions with 1X2 probabilities, recent team form and kick-off times. Review match statistics and check your results.')
    return page.replace('<!-- schedule:start -->','<!-- schedule:start -->\n'+html,1)
