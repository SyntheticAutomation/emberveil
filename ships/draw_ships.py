"""Draws the Emberveil ship illustrations as SVG (1600x900, nose pointing left).
Run: python ships/draw_ships.py  -> writes ships/<hull>.svg"""
import math, os, random

OUT = os.path.dirname(os.path.abspath(__file__))
W, Hc = 1600, 900

# per-hull design: length px, height ratio, nose style, turrets, extras
SHIPS = {
  'corvette':      dict(L=640,  hr=.20, nose='needle', tur=1, eng=1, fins=1, crest=1, win=1),
  'frigate':       dict(L=760,  hr=.22, nose='wedge',  tur=2, eng=2, fins=1, crest=1, win=2),
  'destroyer':     dict(L=880,  hr=.20, nose='wedge',  tur=3, eng=2, fins=1, spine=1, win=2),
  'cruiser':       dict(L=980,  hr=.23, nose='wedge',  tur=3, eng=3, fins=2, tower=1, win=3),
  'battlecruiser': dict(L=1080, hr=.21, nose='needle', tur=4, eng=3, fins=2, tower=1, spine=1, win=3),
  'battleship':    dict(L=1150, hr=.27, nose='ram',    tur=5, eng=4, fins=2, tower=2, win=4),
  'carrier':       dict(L=1180, hr=.28, nose='flat',   tur=2, eng=4, hangar=3, tower=1, win=3),
  'dreadnought':   dict(L=1240, hr=.29, nose='ram',    tur=6, eng=5, fins=2, tower=2, spine=1, win=4, broadside=1),
  'supercarrier':  dict(L=1300, hr=.31, nose='flat',   tur=3, eng=5, hangar=5, tower=2, win=5, fins=1),
  'shuttle':       dict(L=560,  hr=.26, nose='round',  tur=0, eng=1, miner=1, win=1),
  'hauler':        dict(L=760,  hr=.34, nose='blunt',  tur=0, eng=2, cargo=(2, 4), win=1),
  'freighter':     dict(L=980,  hr=.30, nose='blunt',  tur=0, eng=3, cargo=(3, 7), tower=1, win=2),
  'jumpfreighter': dict(L=1080, hr=.30, nose='wedge',  tur=0, eng=3, cargo=(2, 6), ring=1, tower=1, win=2),
  'bulkcarrier':   dict(L=1280, hr=.34, nose='blunt',  tur=1, eng=5, cargo=(4, 10), tower=1, miner=1, win=3),
}

IVORY = ('#fbf5e6', '#e6dcc4', '#b8ab90', '#6f6553')
GOLD, GOLD2 = '#e2b84e', '#a87a22'
EMBER, GLASS = '#ff9a3d', '#9ad8ff'
CARGO = ['#c8843a', '#e8e0cc', '#3a6a8a', '#8a2a2a', '#d4a020', '#2e5a4a']

def P(pts): return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z'

def hull_pts(x0, x1, cy, h, nose):
    L = x1 - x0
    t, b = cy - h / 2, cy + h / 2
    if nose == 'needle':
        return [(x0, cy + h * .04), (x0 + L * .32, t + h * .12), (x0 + L * .62, t), (x1, t + h * .06), (x1, b - h * .1), (x0 + L * .6, b), (x0 + L * .28, b - h * .2)]
    if nose == 'wedge':
        return [(x0, cy + h * .08), (x0 + L * .22, t + h * .1), (x0 + L * .55, t), (x1, t + h * .04), (x1, b - h * .06), (x0 + L * .58, b), (x0 + L * .2, b - h * .14)]
    if nose == 'ram':
        return [(x0 + L * .02, cy - h * .06), (x0 + L * .14, t + h * .08), (x0 + L * .5, t), (x1, t + h * .05), (x1, b - h * .05), (x0 + L * .5, b), (x0 + L * .1, b - h * .1), (x0, cy + h * .14)]
    if nose == 'flat':
        return [(x0, t + h * .18), (x0 + L * .06, t + h * .08), (x1 - L * .05, t), (x1, t + h * .06), (x1, b - h * .06), (x0 + L * .55, b), (x0 + L * .12, b - h * .18), (x0 + L * .02, cy + h * .02)]
    if nose == 'round':
        pts = [(x0 + L * .18 - math.cos(a) * L * .18, cy + math.sin(a) * h * .5) for a in [i / 10 * math.pi for i in range(-5, 6)]]
        pts = [(x, y) for x, y in pts]
        top = [(x0 + L * .18, t), (x1, t + h * .12), (x1, b - h * .1), (x0 + L * .18, b)]
        left = [(x0 + L * .18 - math.cos(a) * L * .18, cy - math.sin(a) * h * .5) for a in [i / 12 * math.pi for i in range(0, 13)]]
        return [(x0 + L * .18, b)] + [(x0 + L * .18 - math.sin(a) * L * .18, cy + math.cos(a) * h * .5) for a in [i / 12 * math.pi for i in range(1, 12)]] + top[:3]
    # blunt
    return [(x0, cy - h * .2), (x0 + L * .06, t + h * .04), (x1, t), (x1, b), (x0 + L * .08, b - h * .02), (x0, cy + h * .26)]

def draw(id, d):
    rnd = random.Random(id)
    L, cx, cy = d['L'], 740, 450
    h = L * d['hr']
    x0, x1 = cx - L / 2, cx + L / 2
    pts = hull_pts(x0, x1, cy, h, d['nose'])
    hp = P(pts)
    s = []
    defs = f'''<defs>
<linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{IVORY[0]}"/><stop offset=".42" stop-color="{IVORY[1]}"/><stop offset=".75" stop-color="{IVORY[2]}"/><stop offset="1" stop-color="{IVORY[3]}"/></linearGradient>
<linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a8f7a"/><stop offset="1" stop-color="#3e3830"/></linearGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe08a"/><stop offset=".5" stop-color="{GOLD}"/><stop offset="1" stop-color="{GOLD2}"/></linearGradient>
<linearGradient id="shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
<radialGradient id="plume" cx="0" cy=".5" r="1"><stop offset="0" stop-color="#fff4d6"/><stop offset=".15" stop-color="#ffc060"/><stop offset=".45" stop-color="{EMBER}" stop-opacity=".55"/><stop offset="1" stop-color="#ff5a1a" stop-opacity="0"/></radialGradient>
<radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="{EMBER}" stop-opacity=".55"/><stop offset="1" stop-color="{EMBER}" stop-opacity="0"/></radialGradient>
<radialGradient id="bglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="{GLASS}" stop-opacity=".7"/><stop offset="1" stop-color="{GLASS}" stop-opacity="0"/></radialGradient>
<linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8f8ff"/><stop offset="1" stop-color="#4aa8e0"/></linearGradient>
<clipPath id="hc"><path d="{hp}"/></clipPath>
<filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
</defs>'''
    s.append(defs)
    # ambient glow under the ship
    s.append(f'<ellipse cx="{cx}" cy="{cy + h * .1}" rx="{L * .55}" ry="{h * .9}" fill="#3a5a8a" opacity=".12" filter="url(#soft)"/>')

    # engine plumes (behind)
    ne = d['eng']; eh = h * .72
    for i in range(ne):
        ey = cy - eh / 2 + eh * (i + .5) / ne
        r = eh / ne * .42
        s.append(f'<ellipse cx="{x1 + 10}" cy="{ey:.1f}" rx="{180 + L * .1:.0f}" ry="{r * 1.3:.1f}" fill="url(#plume)"/>')

    # far-side fins (darker, behind hull)
    for k in range(d.get('fins', 0)):
        fx = x1 - L * (.12 + k * .2)
        s.append(f'<path d="{P([(fx - L*.14, cy - h*.35), (fx + L*.02, cy - h*(.95 + .1*k)), (fx + L*.08, cy - h*(.95 + .1*k)), (fx + L*.06, cy - h*.35)])}" fill="url(#dark)" stroke="{GOLD2}" stroke-width="1.5"/>')
        s.append(f'<path d="{P([(fx - L*.1, cy + h*.3), (fx + L*.03, cy + h*(.85 + .1*k)), (fx + L*.08, cy + h*(.85 + .1*k)), (fx + L*.06, cy + h*.3)])}" fill="url(#dark)" stroke="{GOLD2}" stroke-width="1.5"/>')

    # jump drive ring (back half)
    if d.get('ring'):
        rx = x1 - L * .3
        s.append(f'<ellipse cx="{rx}" cy="{cy}" rx="{h*.22:.0f}" ry="{h*.95:.0f}" fill="none" stroke="#3a4a6a" stroke-width="{h*.09:.0f}"/>')

    # engine block
    s.append(f'<rect x="{x1 - 8}" y="{cy - eh/2 - 6:.1f}" width="{30 + L*.02:.0f}" height="{eh + 12:.1f}" rx="6" fill="url(#dark)" stroke="{GOLD2}" stroke-width="2"/>')
    for i in range(ne):
        ey = cy - eh / 2 + eh * (i + .5) / ne
        r = eh / ne * .4
        nx = x1 + 22 + L * .02
        s.append(f'<path d="M{nx - 10:.1f} {ey - r*.8:.1f} L{nx + 14:.1f} {ey - r:.1f} L{nx + 14:.1f} {ey + r:.1f} L{nx - 10:.1f} {ey + r*.8:.1f}Z" fill="#2a2622" stroke="{GOLD}" stroke-width="2"/>')
        s.append(f'<ellipse cx="{nx + 14:.1f}" cy="{ey:.1f}" rx="{r*.35:.1f}" ry="{r*.92:.1f}" fill="#ffe2a8"/>')
        s.append(f'<ellipse cx="{nx + 18:.1f}" cy="{ey:.1f}" rx="{r*1.4:.1f}" ry="{r*1.6:.1f}" fill="url(#glow)"/>')

    # main hull
    s.append(f'<path d="{hp}" fill="url(#hull)" stroke="#5a5040" stroke-width="2.5" stroke-linejoin="round"/>')
    g = []  # things clipped to the hull
    # panel lines
    nseg = int(L / 46)
    for i in range(1, nseg):
        x = x0 + L * i / nseg + rnd.uniform(-6, 6)
        y1, y2 = cy - h * rnd.uniform(.2, .6), cy + h * rnd.uniform(.2, .6)
        g.append(f'<line x1="{x:.1f}" y1="{y1:.1f}" x2="{x:.1f}" y2="{y2:.1f}" stroke="#8a7e68" stroke-width="1.2" opacity=".55"/>')
    for fy in (-.22, .18, .32):
        g.append(f'<line x1="{x0}" y1="{cy + h*fy:.1f}" x2="{x1}" y2="{cy + h*fy:.1f}" stroke="#8a7e68" stroke-width="1.2" opacity=".5"/>')
    # random plating patches
    for _ in range(int(L / 55)):
        px, py = rnd.uniform(x0 + L*.15, x1 - 40), cy + rnd.uniform(-.4, .35) * h
        g.append(f'<rect x="{px:.1f}" y="{py:.1f}" width="{rnd.uniform(18, 60):.1f}" height="{rnd.uniform(8, 20):.1f}" fill="{rnd.choice([IVORY[0], IVORY[2]])}" opacity=".35" stroke="#7a6e58" stroke-width=".8"/>')
    # belly shadow band
    g.append(f'<rect x="{x0}" y="{cy + h*.32:.1f}" width="{L}" height="{h*.4:.1f}" fill="#2a241c" opacity=".35"/>')
    # gold belt stripe with filigree
    by = cy + h * .06
    g.append(f'<rect x="{x0}" y="{by - h*.035:.1f}" width="{L}" height="{h*.07:.1f}" fill="url(#gold)"/>')
    g.append(f'<rect x="{x0}" y="{by - h*.035:.1f}" width="{L}" height="{h*.07:.1f}" fill="none" stroke="#7a5414" stroke-width="1"/>')
    step = 70
    for i in range(int(L / step)):
        fx = x0 + 40 + i * step; r = h * .028
        g.append(f'<path d="M{fx:.1f} {by:.1f} q{r*1.5:.1f} -{r*1.4:.1f} {r*3:.1f} 0 t{r*3:.1f} 0 M{fx + r*1.5:.1f} {by:.1f} a{r*.6:.1f} {r*.6:.1f} 0 1 1 {r*1.2:.1f} 0" fill="none" stroke="#7a5414" stroke-width="1.4" opacity=".8"/>')
    # cargo containers (logistics)
    if d.get('cargo'):
        rows, cols = d['cargo']
        cx0, cx1 = x0 + L * .27, x1 - L * .14
        top, bot = cy - h * .38, cy + h * .02
        cw, ch = (cx1 - cx0) / cols, (bot - top) / rows
        for r in range(rows):
            for c in range(cols):
                col = rnd.choice(CARGO)
                X, Y = cx0 + c * cw + 3, top + r * ch + 3
                g.append(f'<rect x="{X:.1f}" y="{Y:.1f}" width="{cw - 6:.1f}" height="{ch - 6:.1f}" rx="2" fill="{col}" stroke="#2a2018" stroke-width="1.5"/>')
                for k in range(1, 4):
                    g.append(f'<line x1="{X + (cw - 6)*k/4:.1f}" y1="{Y + 2:.1f}" x2="{X + (cw - 6)*k/4:.1f}" y2="{Y + ch - 8:.1f}" stroke="#000" stroke-width="1" opacity=".22"/>')
                g.append(f'<rect x="{X:.1f}" y="{Y:.1f}" width="{cw - 6:.1f}" height="{(ch - 6)*.25:.1f}" fill="#fff" opacity=".18"/>')
    # hangar bays (carriers)
    for i in range(d.get('hangar', 0)):
        n = d['hangar']; hx = x0 + L * .16 + i * (L * .5 / n); hw = L * .5 / n - 16
        g.append(f'<rect x="{hx:.1f}" y="{cy + h*.12:.1f}" width="{hw:.1f}" height="{h*.2:.1f}" rx="4" fill="#120e0a" stroke="{GOLD}" stroke-width="2"/>')
        g.append(f'<rect x="{hx + 4:.1f}" y="{cy + h*.27:.1f}" width="{hw - 8:.1f}" height="{h*.03:.1f}" fill="{EMBER}" opacity=".85"/>')
        for k in range(5):
            g.append(f'<circle cx="{hx + 6 + k*(hw - 12)/4:.1f}" cy="{cy + h*.14:.1f}" r="2.2" fill="{GLASS}"/>')
    # windows
    for row in range(d['win']):
        wy = cy - h * (.12 + row * .07)
        wx0, wx1 = x0 + L * (.3 + row * .04), x1 - L * (.12 + row * .05)
        x = wx0
        while x < wx1:
            if rnd.random() < .8:
                g.append(f'<rect x="{x:.1f}" y="{wy:.1f}" width="7" height="4" rx="1" fill="{GLASS}" opacity="{rnd.uniform(.6, 1):.2f}"/>')
            x += 13
    # broadside gun ports
    if d.get('broadside'):
        for i in range(14):
            gx = x0 + L * .25 + i * L * .045
            g.append(f'<rect x="{gx:.1f}" y="{cy + h*.18:.1f}" width="{L*.025:.1f}" height="{h*.07:.1f}" rx="3" fill="#1a1612" stroke="{GOLD2}" stroke-width="1.2"/><circle cx="{gx + L*.0125:.1f}" cy="{cy + h*.215:.1f}" r="{h*.018:.1f}" fill="{EMBER}"/>')
    g.append(f'<path d="{hp}" fill="url(#shade)"/>')
    s.append(f'<g clip-path="url(#hc)">{"".join(g)}</g>')

    # ring front half
    if d.get('ring'):
        rx = x1 - L * .3
        s.append(f'<path d="M{rx} {cy - h*.95:.1f} A{h*.22:.1f} {h*.95:.1f} 0 0 0 {rx} {cy + h*.95:.1f}" fill="none" stroke="url(#gold)" stroke-width="{h*.08:.1f}"/>')
        s.append(f'<path d="M{rx} {cy - h*.95:.1f} A{h*.22:.1f} {h*.95:.1f} 0 0 0 {rx} {cy + h*.95:.1f}" fill="none" stroke="{GLASS}" stroke-width="3" opacity=".9"/>')
        s.append(f'<ellipse cx="{rx - h*.18:.1f}" cy="{cy}" rx="{h*.25:.1f}" ry="{h*.9:.1f}" fill="url(#bglow)" opacity=".5"/>')

    # dorsal spine
    top_y = cy - h / 2
    if d.get('spine'):
        s.append(f'<path d="{P([(x0 + L*.3, top_y + h*.08), (x0 + L*.4, top_y - h*.06), (x1 - L*.08, top_y - h*.06), (x1 - L*.02, top_y + h*.06)])}" fill="url(#hull)" stroke="#5a5040" stroke-width="2"/>')
        s.append(f'<line x1="{x0 + L*.4:.1f}" y1="{top_y - h*.03:.1f}" x2="{x1 - L*.08:.1f}" y2="{top_y - h*.03:.1f}" stroke="url(#gold)" stroke-width="4"/>')
        top_y -= h * .06
    # bridge towers
    for k in range(d.get('tower', 0)):
        tx = x1 - L * (.24 + k * .2); tw = L * .09; th = h * (.32 + .06 * (1 - k))
        ty = cy - h / 2 + h * .06
        s.append(f'<path d="{P([(tx - tw*.6, ty), (tx - tw*.45, ty - th), (tx + tw*.5, ty - th), (tx + tw*.6, ty)])}" fill="url(#hull)" stroke="#5a5040" stroke-width="2"/>')
        s.append(f'<path d="{P([(tx - tw*.52, ty - th*.62), (tx - tw*.47, ty - th*.86), (tx + tw*.45, ty - th*.86), (tx + tw*.5, ty - th*.62)])}" fill="url(#glass)" stroke="{GOLD}" stroke-width="1.5"/>')
        s.append(f'<line x1="{tx - tw*.48:.1f}" y1="{ty - th:.1f}" x2="{tx + tw*.5:.1f}" y2="{ty - th:.1f}" stroke="url(#gold)" stroke-width="4"/>')
        s.append(f'<line x1="{tx:.1f}" y1="{ty - th:.1f}" x2="{tx + tw*.2:.1f}" y2="{ty - th - h*.18:.1f}" stroke="#8a7e68" stroke-width="2"/><circle cx="{tx + tw*.2:.1f}" cy="{ty - th - h*.18:.1f}" r="3" fill="{EMBER}"/>')
    # turrets on the top line
    nt = d['tur']
    for i in range(nt):
        tx = x0 + L * (.2 + .55 * (i + .5) / max(nt, 1))
        # find hull top at tx by sampling polygon edges
        ty = top_at(pts, tx) + 4
        r = h * .1 + L * .006
        s.append(f'<path d="M{tx - r*1.2:.1f} {ty:.1f} A{r*1.2:.1f} {r:.1f} 0 0 1 {tx + r*1.2:.1f} {ty:.1f}Z" fill="url(#hull)" stroke="#5a5040" stroke-width="2"/>')
        for b in (-.32, 0):
            s.append(f'<rect x="{tx - r*3.2:.1f}" y="{ty - r*(.62 - b):.1f}" width="{r*2.8:.1f}" height="{r*.26:.1f}" rx="2" fill="#4a443a" stroke="{GOLD2}" stroke-width="1"/>')
        s.append(f'<path d="M{tx - r*1.1:.1f} {ty - r*.15:.1f} L{tx + r*1.1:.1f} {ty - r*.15:.1f}" stroke="url(#gold)" stroke-width="3"/>')
    # mining arm
    if d.get('miner'):
        mx = x0 + L * .32; my = cy + h / 2 - h * .08
        s.append(f'<path d="M{mx:.1f} {my:.1f} l-{L*.06:.1f} {h*.28:.1f} l-{L*.05:.1f} 0" fill="none" stroke="#6a6050" stroke-width="{max(5, h*.05):.1f}" stroke-linecap="round" stroke-linejoin="round"/>')
        ex, ey = mx - L * .11, my + h * .28
        s.append(f'<circle cx="{ex:.1f}" cy="{ey:.1f}" r="{max(6, h*.06):.1f}" fill="#2a2622" stroke="{GOLD}" stroke-width="2"/><circle cx="{ex:.1f}" cy="{ey:.1f}" r="{max(14, h*.15):.1f}" fill="url(#bglow)"/>')
    # cockpit glass at nose
    nx = pts[0][0]
    cpx = x0 + L * (.1 if d['nose'] in ('needle', 'wedge') else .07)
    cpy = top_at(pts, cpx + L * .04) + h * .1
    s.append(f'<path d="M{cpx:.1f} {cpy + h*.06:.1f} Q{cpx + L*.03:.1f} {cpy - h*.05:.1f} {cpx + L*.09:.1f} {cpy:.1f} L{cpx + L*.09:.1f} {cpy + h*.08:.1f}Z" fill="url(#glass)" stroke="{GOLD}" stroke-width="2"/>')
    # heraldic flame crest
    if d.get('crest', 1):
        kx, ky, kr = x0 + L * (.17 if d.get('cargo') else .36), cy - h * (.02 if d.get('cargo') else .06), h * (.11 if d.get('cargo') else .14)
        s.append(f'<path d="M{kx - kr:.1f} {ky - kr:.1f} L{kx + kr:.1f} {ky - kr:.1f} L{kx + kr:.1f} {ky + kr*.2:.1f} Q{kx + kr:.1f} {ky + kr:.1f} {kx:.1f} {ky + kr*1.3:.1f} Q{kx - kr:.1f} {ky + kr:.1f} {kx - kr:.1f} {ky + kr*.2:.1f}Z" fill="#5a1420" stroke="url(#gold)" stroke-width="{max(2, kr*.12):.1f}"/>')
        s.append(f'<path d="M{kx:.1f} {ky - kr*.7:.1f} C{kx + kr*.55:.1f} {ky - kr*.1:.1f} {kx + kr*.5:.1f} {ky + kr*.7:.1f} {kx:.1f} {ky + kr*.85:.1f} C{kx - kr*.5:.1f} {ky + kr*.7:.1f} {kx - kr*.45:.1f} {ky:.1f} {kx - kr*.1:.1f} {ky - kr*.25:.1f} C{kx - kr*.05:.1f} {ky + kr*.15:.1f} {kx + kr*.15:.1f} {ky + kr*.1:.1f} {kx:.1f} {ky - kr*.7:.1f}Z" fill="{EMBER}"/>')
        s.append(f'<path d="M{kx:.1f} {ky:.1f} C{kx + kr*.25:.1f} {ky + kr*.3:.1f} {kx + kr*.2:.1f} {ky + kr*.65:.1f} {kx:.1f} {ky + kr*.7:.1f} C{kx - kr*.2:.1f} {ky + kr*.65:.1f} {kx - kr*.2:.1f} {ky + kr*.3:.1f} {kx:.1f} {ky:.1f}Z" fill="#ffe2a8"/>')
    # rim light along the top edge
    s.append(f'<path d="{hp}" fill="none" stroke="#fffaf0" stroke-width="1.5" opacity=".6" clip-path="url(#hc)" transform="translate(0 2)"/>')
    # nav lights
    s.append(f'<circle cx="{nx + 6:.1f}" cy="{pts[0][1]:.1f}" r="4" fill="#ff5a5a"/><circle cx="{nx + 6:.1f}" cy="{pts[0][1]:.1f}" r="12" fill="#ff5a5a" opacity=".25"/>')
    s.append(f'<circle cx="{x1 - 20:.1f}" cy="{cy - h/2 + 8:.1f}" r="4" fill="#7aff9a"/><circle cx="{x1 - 20:.1f}" cy="{cy - h/2 + 8:.1f}" r="12" fill="#7aff9a" opacity=".25"/>')
    # fit the whole ship (fins, towers, plume) into the frame
    up = h * max(.56 + (.18 if d.get('spine') else 0), *(.95 + .1 * k for k in range(d.get('fins', 0))), *(.88 + .06 * (1 - k) for k in range(d.get('tower', 0))), .95 if d.get('ring') else 0)
    dn = h * max(.6, *(.85 + .1 * k + .03 for k in range(d.get('fins', 0))), .95 if d.get('ring') else 0, .62 if d.get('miner') else 0)
    left, right = x0 - 16, x1 + 190 + L * .1
    k = min(760 / (up + dn), 1480 / (right - left))
    mx, my = (left + right) / 2, cy + (dn - up) / 2
    body = f'<g transform="translate({W/2} {Hc/2}) scale({k:.4f}) translate({-mx:.1f} {-my:.1f})">' + '\n'.join(s) + '</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {Hc}" width="{W}" height="{Hc}">\n{body}\n</svg>\n'

def top_at(pts, x):
    """highest hull y at a given x (smallest y among edge intersections)"""
    ys = []
    n = len(pts)
    for i in range(n):
        (ax, ay), (bx, by) = pts[i], pts[(i + 1) % n]
        if (ax - x) * (bx - x) <= 0 and ax != bx:
            ys.append(ay + (by - ay) * (x - ax) / (bx - ax))
    return min(ys) if ys else 450

if __name__ == '__main__':
    for k, d in SHIPS.items():
        with open(os.path.join(OUT, k + '.svg'), 'w', encoding='utf8') as f:
            f.write(draw(k, d))
    print('wrote', len(SHIPS))
