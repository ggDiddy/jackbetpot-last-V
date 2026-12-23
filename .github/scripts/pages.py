"""Static competition pages, built from the same API snapshot as the V4 board."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from html import escape as esc
import json

BASE='https://jackbetpot.com'
EAT=timezone(timedelta(hours=3))
PAGES={
 'DAY':('kenya-football-today','Today in Kenya','Football predictions today in Kenya','See today’s football fixtures in East Africa Time, compare recent scoring records and check the latest completed matches from six European competitions.'),
 'PL':('football/premier-league','Premier League','Premier League fixtures, form & results','Find Premier League kick-off times in Nairobi, see each team’s recent form and compare published picks with final scores.'),
 'CL':('football/champions-league','Champions League','Champions League fixtures & results','Check Champions League kick-off times in EAT. Understand how regular-time results differ from extra time, penalties and aggregate scores.'),
 'KE':('kenya-jackpot-predictions','Kenya jackpot','Kenya jackpot predictions & fixture checklist','Check football fixtures in Kenya time, compare published 1X2 picks and mark your own 13, 15 or 17 match sheet for printing.')}
def date(s):
    return datetime.fromisoformat(s.replace('Z','+00:00')).astimezone(EAT)

def links(skip=''):
    items=''.join(f'<a href="/{slug}/">{label}</a>' for k,(slug,label,*_) in PAGES.items() if k!=skip)
    items+='<a href="/sportpesa-jackpot-guide/">SportPesa guide</a><a href="/betika-jackpot-guide/">Betika guide</a>'
    return '<nav class="jb-links" aria-label="Football guides">'+items+'</nav>'

def match(m,kenya=False):
    a,b=map(esc,m['teams'])
    goals=m['score']
    t=date(m['start'])
    stamp=t.strftime('%d %b %Y · %H:%M EAT') if m['status']!='SCHEDULED' else t.strftime('%d %b %Y · Time TBC')
    stamp=(esc(m['league'])+' · ' if kenya else '')+stamp
    score=f'{goals[0]} – {goals[1]}' if goals else 'v'
    row=f'<article class="fixture"><time datetime="{t.isoformat()}">{stamp}</time><div class="pair"><b>{a}</b><strong>{score}</strong><b>{b}</b></div>'
    if not goals and not kenya and m.get('stats'):
        row+='<div class="forms">'
        for s in m['stats']:
            form=esc(s['form']) or '—'
            row+=f'<span>{form} · {int(s["points"])} pts</span>'
        row+='</div>'
    if m.get('tip') and date(m['tip']['at'])<t:
        tip=m['tip']
        label='Form pick '+esc(tip['pick'])+' · Saved '+date(tip['at']).strftime('%d %b %H:%M EAT')
        if goals:
            actual='X' if goals[0]==goals[1] else ('1' if goals[0]>goals[1] else '2')
            label+= ' · Correct' if actual==tip['pick'] else ' · Missed'
        row+=f'<p class="pick">{label}</p>'
    return row+'</article>'

def section(title,rows,empty,kenya=False):
    return f'<h2>{title}</h2>'+(''.join(match(m,kenya) for m in rows) or f'<p>{empty}</p>')

def sheet():
    lines=''.join(f'<tr><td>{i}</td><td></td><td></td><td></td><td></td></tr>' for i in range(1,18))
    return f'''<section id="sheet"><h2>Printable jackpot checklist</h2>
<p>Round __________ &nbsp; Closing time (EAT) __________</p>
<p>Use the first 13, 15 or 17 rows to match your round. Copy your own fixtures in the published order. Leave postponed results blank until the round is settled.</p>
<button type="button" onclick="window.print()" hidden id="print">Print blank sheet</button>
<script>document.getElementById('print').hidden=false</script>
<table><thead><tr><th>#</th><th>Home</th><th>Away</th><th>Pick</th><th>Result</th></tr></thead><tbody>{lines}</tbody></table>
<p>1 = home win · X = draw · 2 = away win</p></section>'''

def content(k,rows,now):
    ke=k=='KE'
    future=[m for m in rows if date(m['start'])>now and m['status'] in ('TIMED','SCHEDULED')]
    past=[m for m in rows if date(m['start'])<=now and m['score']][::-1]
    if k=='DAY':
        from daily import daily
        return daily(rows,now,match,date)
    if ke:
        body='''<p class="intro">Check your round against the fixture list below. These are European matches in Kenya time. No operator’s jackpot card is supplied here.</p>
<div class="quick"><a href="#sheet">Printable 13 / 15 / 17 match sheet ↓</a><a href="/predictions#checker">Check 1X2 results →</a></div>'''
        picks=[m for m in future if m.get('tip')]
        body+=section('Published form picks',picks,'No qualifying picks at this update. Picks can appear from 36 hours before kick-off. A listed fixture by itself is not a prediction.',True)
        body+=section('Upcoming fixtures in Kenya time',future[:10],'No confirmed fixtures in the next seven days.',True)
        body+='''<h2>Check the date and team order</h2><p>A match at 21:30 UTC on Saturday is a Sunday fixture at 00:30 in Nairobi. Compare the round number and home team before copying a row. The entry deadline can be earlier than kick-off.</p>
<p>If two lists reverse the teams, a home win on one becomes an away win on the other. Verify the official order before assigning 1 or 2. A draw stays X.</p><p><a href="/kenya">Convert UTC to Nairobi time →</a></p>'''+sheet()
        return body
    if k=='PL':
        body='''<p class="intro">Compare the home and away sides before kick-off. The letters show up to five earlier Premier League games, oldest first. W means win, D draw and L loss.</p>'''
        guide='''<h2>Why a points gap can be misleading</h2><p>Two teams can each have nine points from five games. Three wins and two losses give nine points, as do two wins and three draws. Look at the sequence alongside the total.</p><p>The form rule uses only Premier League games this season. Cup results do not count. A pick requires five games on both sides and a gap of at least five points. We publish qualifying picks within 36 hours of kick-off and stop adding them 30 minutes beforehand.</p>'''
    else:
        body='''<p class="intro">Kick-offs are in Nairobi time. Scores cover regulation time including stoppage time. Form reads from oldest to newest and uses Champions League games only (W win, D draw, L loss).</p>'''
        guide='''<h2>Who won the match and who advanced?</h2><p>Suppose the first leg ends 2–0. The return leg finishes 1–1 after 90 minutes. The team leading on aggregate advances, but the return leg’s 1X2 result is X.</p><p>If a tie goes to penalties, a shootout win does not count as a regulation-time win. A match without a confirmed regulation score is left out of the results below.</p><h2>Why some teams have no pick</h2><p>Domestic league form is excluded. Both sides need five completed games in this competition this season. A gap of five points or more can produce a pick in the 36 hours before kick-off. Unknown opponents are omitted until the pairing is confirmed.</p>'''
    body+=section('Next fixtures',future[:12],'No confirmed pairings in the current data. Check back after the next schedule update.')
    body+=guide+section('Recent results',past[:8],'No completed matches with confirmed regulation scores in this update.')
    return body

def render(feed,extended=None):
    now=date(feed['updated'])
    for k,(slug,label,title,description) in PAGES.items():
        rows=feed['matches']
        if k not in ('KE','DAY'):
            rows=(extended or {}).get(k,[m for m in rows if m['league']==label])
        rows=sorted(rows,key=lambda m:m['start'])
        parent=('Kenya','/kenya') if k in ('KE','DAY') else ('Football','/football/')
        trail=[('Home','/'),parent,(label,'/'+slug+'/')]
        schema={'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i,'name':name,'item':BASE+p} for i,(name,p) in enumerate(trail,1)]}
        html=f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} | JackBetPot</title><meta name="description" content="{esc(description)}">
<link rel="canonical" href="{BASE}/{slug}/"><link rel="icon" href="/images/icon.png">
<link rel="stylesheet" href="/football/guides.css">
<script type="application/ld+json">{json.dumps(schema)}</script><link rel="stylesheet" href="/css/layout84.css"><script defer src="/js/layout84.js"></script></head>
<body class="jb-guide"><div id="jb84-top"></div><div class="jb84-head" role="banner"><div class="jb84-row"><a href="/" aria-label="JackBetPot home"><img width="154" height="56" src="/images/brand.webp" alt="JackBetPot"></a><button type="button" aria-expanded="false" aria-controls="jb84-menu"><span aria-hidden="true"></span>Menu</button><nav id="jb84-menu" aria-label="Main navigation"><a href="/">Home</a><a href="/sportsbooks">Sportsbooks</a><a href="/casinos">Casinos</a><a href="/predictions">Predictions</a><a href="/football/">Football</a><a href="/betting-school">Betting School</a><a href="/faq">FAQ</a></nav></div><nav class="jb-shortcuts" aria-label="Quick navigation"><div><a id="jb-return" href="/football/">Back</a><a href="/">Home</a><a href="/predictions">Predictions</a><a href="/football/">Football</a><a href="/betting-school">School</a></div></nav></div><header>
<div class="mast"><div><a href="{parent[1]}">{parent[0]}</a> &nbsp; / &nbsp; {label}<h1>{esc(title)}</h1>
<p>Updated <time datetime="{now.isoformat()}">{now.strftime('%d %b %Y · %H:%M EAT')}</time> · Scores may be delayed</p></div></div></header>
<main>{content(k,rows,now)}<p class="credit">Data provided by <a href="https://www.football-data.org/">football-data.org</a>. <a href="/predictions">Check the latest fixtures and prediction history →</a></p>
{links(k)}</main><footer class="jb84-foot"><div class="jb84-inner"><div class="jb84-brand"><a href="/"><img src="/images/crest.webp" width="38" height="46" alt="">JackBetPot</a><a href="#jb84-top" data-up>Back to top ↑</a></div>
<div class="jb84-cols"><div><strong>Explore</strong><a href="/sportsbooks">Sportsbooks</a><a href="/casinos">Casinos</a><a href="/predictions">Predictions</a><a href="/football/">Football</a></div>
<div><strong>Resources</strong><a href="/betting-school">Betting School</a><a href="/football/form-calculator/">Form calculator</a><a href="/betting-glossary/">Glossary</a><a href="/faq">FAQ</a></div>
<div><strong>JackBetPot</strong><a href="/about/">About us</a><a href="/lucas-olivan">Our author</a><a href="/editorial-policy/">Editorial policy</a><a href="mailto:jack.bet.pot.demko@gmail.com">Contact us</a></div>
<div><strong>Player safety</strong><a href="/responsible-gambling/">Gambling support</a><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a></div></div>
<div class="jb84-end"><b>18+</b><span>Adults only. Gambling involves risk. No result is guaranteed.</span><span>© 2026 JackBetPot</span></div></div></footer></body></html>'''
        path=Path(slug)/'index.html'
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_text(html,encoding='utf-8')
