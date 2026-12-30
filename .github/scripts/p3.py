"""Derived probabilities from a frozen P1 forecast. No live inputs."""
from math import exp, isfinite

def markets(record):
    a,b=record['goals']
    home,draw,away=record['p']
    if not all(isfinite(v) and 0<v<=5 for v in (a,b)):
        raise ValueError('Invalid rates')
    if not all(0<=v<=1 for v in (home,draw,away)) or abs(home+draw+away-1)>1e-6:
        raise ValueError('Invalid 1X2')
    total=a+b
    return {'BTTS':(1-exp(-a))*(1-exp(-b)),
            'Over 2.5':1-exp(-total)*(1+total+total**2/2),
            '1X':1-away,'X2':1-home,'12':1-draw}

def panel(record):
    try:
        values=markets(record)
    except (ValueError,TypeError,KeyError,OverflowError):
        return ''
    def pair(key,title,left,right):
        x=round(values[key]*1000)
        return f'''<div class="pm-group"><h4>{title}</h4>
<div class="pm-line"><span>{left} <b>{x/10:.1f}%</b></span><span>{right} <b>{(1000-x)/10:.1f}%</b></span></div>
<div class="pm-rail" aria-hidden="true"><i style="width:{x/10:.1f}%"></i></div></div>'''
    double=''.join(f'<div><b>{k} · {values[k]:.1%}</b><span>{name}</span></div>' for k,name in [('1X','Home or draw'),('X2','Draw or away'),('12','Either team wins')])
    return f'''<details class="pm"><summary>BTTS, goals &amp; double chance</summary>
{pair('BTTS','Both teams to score','Yes','No')}
{pair('Over 2.5','Total goals','Over 2.5','Under 2.5')}
<p>Over means at least three goals. A 2–0 score is under with BTTS No. A 1–1 score is also under, but BTTS Yes.</p>
<h4>Double chance</h4><div class="pm-double">{double}</div>
<p>These outcomes overlap. A draw counts for both 1X and X2, so the three percentages total about 200%.</p>
<p class="pm-info">In our two-season replay, BTTS did slightly worse than league averages. The advantage for total goals varied by season. <a href="#pf-test">See the test</a>.</p>
<p>Experimental estimates for 90 minutes plus stoppage time. Goals use P1’s saved scoring rates and assume independent team scores. Double chance combines the saved 1X2 probabilities.</p></details>'''
