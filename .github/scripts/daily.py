from html import escape

def daily(rows,now,match,date):
    current=[m for m in rows if date(m['start']).date()==now.date()]
    next_day=[m for m in rows if date(m['start']).date()>now.date() and m['status'] in ('TIMED','SCHEDULED')]
    future=[m for m in current if date(m['start'])>now and m['status'] in ('TIMED','SCHEDULED')]
    done=[m for m in current if m['score']]
    pending=[m for m in current if not m['score'] and m not in future]
    def detail(m):
        card=match(m,True)
        if not all('n' in s for s in m.get('stats',[])) or not m.get('stats'):
            return card
        lines=[]
        for name,s in zip(m['teams'],m['stats']):
            n=s['n']
            record=f'Over 2.5 {s["over"]}/{n} · Under 2.5 {n-s["over"]}/{n} · BTTS {s["btts"]}/{n}' if n else 'No prior games'
            lines.append(f'<p><b>{escape(name)}</b> · {record}</p>')
        return card.replace('</article>','<details><summary>Recent scoring records</summary>'+''.join(lines)+'</details></article>')
    text=f'<p class="intro">{now.strftime("%A, %d %B %Y")} in Nairobi. This page covers five European leagues and the Champions League. The date follows East Africa Time (UTC+3).</p>'
    text+='<div class="quick"><a href="/predictions">All fixtures and history →</a><a href="/kenya">Convert kick-off times →</a></div>'
    text+='<h2>Today’s fixtures and form picks</h2>'
    if not current:
        text+='<p>No matches are listed for this date in the six competitions we cover.</p>'
    elif not future:
        text+='<p>No further confirmed kick-offs are listed for today.</p>'
    else:
        text+=''.join(detail(m) for m in future)
    if pending:
        text+='<h2>Awaiting a confirmed result</h2>'
        for m in pending:
            text+='<p>'+escape(' v '.join(m['teams']))+' · '+escape(m['status'].replace('_',' ').title())+'</p>'
    if done:
        text+='<h2>Today’s final scores</h2>'+''.join(match(m,True) for m in done)
    if not future and next_day:
        text+='<h2>Next scheduled matches</h2><p>These games fall on a later date in Kenya.</p>'+''.join(detail(m) for m in next_day[:5])
    return text+'''<h2>How to read the scoring record</h2>
<p>Each row counts up to five earlier games in the same competition this season. A 3–0 score counts as over 2.5 goals but not both teams to score (BTTS). A 1–1 draw counts as BTTS and under 2.5. These counts describe past games.</p>
<h2>Why a fixture may have no pick</h2>
<p>A form pick appears only when both sides have five earlier results and their points differ by at least five. The window opens 36 hours before kick-off. A match with no pick is left unmarked. Check the update time above before comparing results.</p>'''
