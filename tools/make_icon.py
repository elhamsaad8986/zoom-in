"""Generates the original Zoom In icon (nested cells + DNA heart) as SVG."""
import math, sys

def blob(cx, cy, r, wob=0.035, k=3, ph=0.0, n=120):
    pts = []
    for i in range(n):
        a = 2*math.pi*i/n
        rr = r*(1+wob*math.sin(k*a+ph)+wob*0.5*math.sin((k+2)*a+ph*1.7))
        pts.append((cx+rr*math.cos(a), cy+rr*math.sin(a)))
    return smooth(pts, True)

def smooth(pts, closed):
    # Catmull-Rom -> cubic bezier
    n = len(pts); d = f"M{pts[0][0]:.1f},{pts[0][1]:.1f}"
    rng = range(n) if closed else range(n-1)
    for i in rng:
        p0 = pts[(i-1) % n] if closed or i > 0 else pts[i]
        p1 = pts[i]; p2 = pts[(i+1) % n]
        p3 = pts[(i+2) % n] if closed or i+2 < n else p2
        c1 = (p1[0]+(p2[0]-p0[0])/6, p1[1]+(p2[1]-p0[1])/6)
        c2 = (p2[0]-(p3[0]-p1[0])/6, p2[1]-(p3[1]-p1[1])/6)
        d += f" C{c1[0]:.1f},{c1[1]:.1f} {c2[0]:.1f},{c2[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}"
    return d + (" Z" if closed else "")

def heart(t):
    x = 16*math.sin(t)**3
    y = 13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t)
    return x, -y

def dna_heart(cx, cy, s, amp, turns, sw):
    N = 400
    base = [heart(2*math.pi*i/N) for i in range(N)]
    base = [(cx+x*s, cy+y*s+1.5*s) for x, y in base]
    A, B, rungs = [], [], []
    for i in range(N):
        p0 = base[(i-1) % N]; p2 = base[(i+1) % N]
        tx, ty = p2[0]-p0[0], p2[1]-p0[1]; L = math.hypot(tx, ty) or 1
        nx, ny = -ty/L, tx/L
        w = amp*math.sin(2*math.pi*turns*i/N)
        A.append((base[i][0]+nx*w, base[i][1]+ny*w))
        B.append((base[i][0]-nx*w, base[i][1]-ny*w))
    step = N//(turns*2)
    for j in range(turns*2):
        i = j*step + step//2
        if abs(math.sin(2*math.pi*turns*i/N)) > 0.6 and not (i < N*0.06 or i > N*0.94 or abs(i-N/2) < N*0.06):
            rungs.append((A[i], B[i], j))
    out = []
    cols = ['#ff6fae', '#33cfc4', '#ffb35c', '#8f7bff']
    for a, b, j in rungs:
        out.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{cols[j%4]}" stroke-width="{sw*0.62:.1f}" stroke-linecap="round"/>')
    out.append(f'<path d="{smooth(A[::4], True)}" fill="none" stroke="url(#gA)" stroke-width="{sw:.1f}" stroke-linecap="round"/>')
    out.append(f'<path d="{smooth(B[::4], True)}" fill="none" stroke="url(#gB)" stroke-width="{sw:.1f}" stroke-linecap="round"/>')
    return "\n".join(out)

def icon(maskable=False, bg=True):
    S = 512; c = 256
    k = 0.80 if maskable else 1.0  # maskable keeps art in the safe zone
    R = lambda v: v*k
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}" width="{S}" height="{S}">',
    '''<defs>
 <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8cc6"/><stop offset=".55" stop-color="#c49bff"/><stop offset="1" stop-color="#2fd3c6"/></linearGradient>
 <radialGradient id="c1" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></radialGradient>
 <radialGradient id="c3" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffeef7"/></radialGradient>
 <linearGradient id="gA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4f9d"/><stop offset="1" stop-color="#ff8a5c"/></linearGradient>
 <linearGradient id="gB" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14b8b0"/><stop offset="1" stop-color="#5a8bff"/></linearGradient>
</defs>''']
    if bg:
        if maskable:
            parts.append(f'<rect width="{S}" height="{S}" fill="url(#bg)"/>')
        else:
            parts.append(f'<rect x="16" y="16" width="480" height="480" rx="120" fill="url(#bg)"/>')
    # outer cell
    parts.append(f'<path d="{blob(c, c+4*k, R(196), .018, 3, .4)}" fill="url(#c1)" stroke="#fff" stroke-opacity=".95" stroke-width="{R(13):.1f}"/>')
    # tiny organelles in outer ring
    for ang, rr, col in [(200, 172, '#fff'), (320, 168, '#fff'), (35, 170, '#fff'), (120, 176, '#fff')]:
        a = math.radians(ang)
        parts.append(f'<ellipse cx="{c+R(rr)*math.cos(a)*0.9:.1f}" cy="{c+4*k+R(rr)*math.sin(a)*0.9:.1f}" rx="{R(9):.1f}" ry="{R(6):.1f}" fill="{col}" fill-opacity=".75" transform="rotate({ang} {c+R(rr)*math.cos(a)*0.9:.1f} {c+4*k+R(rr)*math.sin(a)*0.9:.1f})"/>')
    parts.append(f'<path d="{blob(c+R(-6), c+R(10), R(140), .02, 4, 1.3)}" fill="#fff" fill-opacity=".26" stroke="#fff" stroke-opacity=".95" stroke-width="{R(11):.1f}"/>')
    parts.append(f'<path d="{blob(c+R(-2), c+R(14), R(96), .02, 3, 2.1)}" fill="url(#c3)" stroke="#fff" stroke-width="{R(8):.1f}"/>')
    parts.append(dna_heart(c+R(-2), c+R(8), R(4.3), R(7), 9, R(8)))
    parts.append('</svg>')
    return "\n".join(parts)

if __name__ == "__main__":
    out = sys.argv[1]
    open(f"{out}/icon.svg", "w").write(icon())
    open(f"{out}/icon-maskable.svg", "w").write(icon(maskable=True))
    open(f"{out}/mark.svg", "w").write(icon(bg=False))
