#!/usr/bin/env python3
"""Move old DugoutLab styling to the one design system in css/tokens.css.

  python3 .github/scripts/restyle.py [file ...]    default: every page, script and stylesheet

It is safe to run twice. Use it on a branch that was started before the
December 2026 redesign: run it there first, commit, then merge main.
Only looks change here: colors, font names, italics, shouting labels and tiny text.
"""
import glob, re, sys

HEX = {
    # greens
    '0f1f18': '102b20', '15291f': '17382a', '1a3024': '1d4232', '0a1610': '0b2018', '12241b': '17382a', '10210f': '102b20', '1a3a2a': '102b20',
    '286342': '216044', '3a8a5e': '216044', '2d6a4a': '216044', '17291f': '17221c', '14241b': '17221c', '050b08': '081610',
    # golds
    'c8862e': 'e8ad38', 'd9973d': 'f3bd50', 'e2a85a': 'f2c566', 'a06e1f': 'e8ad38', 'c8892a': 'e8ad38', 'c8781a': 'e8ad38', 'c98d1c': 'e8ad38',
    'f2b85c': 'f2c566', 'e7b04f': 'e8ad38', 'd99840': 'e8ad38', 'a85f12': 'f3bd50',
    # papers and creams
    'f4efe6': 'f7f8f5', 'f7f3e9': 'f7f8f5', 'f8f7f2': 'f7f8f5', 'ebe3d2': 'eef2ee', 'f3eee2': 'eef2ee', 'eaf0e8': 'eef2ee', 'ece5d5': 'eef2ee',
    'fbf8f1': 'ffffff', 'fffdf8': 'ffffff', 'faf7ef': 'ffffff', 'd8d0bf': 'dde3de', 'e5dcc4': 'dde3de', 'd9dfd3': 'dde3de', 'fbf2dc': 'fbf1da', 'fbf1e1': 'fbf1da',
    # text
    '3d4a41': '45544b', '495c52': '526159', '5a655d': '526159', '4b574e': '526159', '5b574c': '526159', '8a5a12': '216044', '7a4c0f': '216044', '6e470d': '216044',
}
RGB = {
    '200,134,46': '232,173,56', '232,178,58': '232,173,56', '231,176,79': '232,173,56', '200,120,26': '232,173,56', '226,168,90': '242,197,102',
    '244,239,230': '247,248,245', '246,242,231': '247,248,245', '241,237,228': '247,248,245', '15,31,24': '16,43,32', '10,22,16': '11,32,24',
    '5,11,8': '8,22,16', '5,12,8': '8,22,16', '26,58,42': '16,43,32', '45,106,74': '33,96,68', '110,148,118': '33,96,68',
}

# Forest and gold to graphite and neon (the Sports Science look, December 27)
HEX2 = {'102b20':'171A1D','17382a':'23272B','1d4232':'2C3136','0b2018':'0F1113','081610':'0B0C0E','216044':'171A1D','184a34':'000000','e8ad38':'B9FF2E','f3bd50':'CBFF63','f2c566':'CBFF63',
'e8f0eb':'EDF0F2','fbf1da':'F3F5F6','7fa792':'A3ADB4','cfe0d6':'E5E8EA','6fa98a':'8A9299','b9d3c5':'C9CFD3','c9d8ce':'C2C9CE','f7f8f5':'F3F5F6','eef2ee':'EDF0F2','dde3de':'DFE4E7','17221c':'171A1D','526159':'59616A','45544b':'4A5157','55685d':'59616A',
'5fa382':'8A9299','74b894':'B4BCC2','4a9d6e':'6B747B','7a9480':'A3ADB4','5c7a62':'6B747B','3e5a43':'3A4046','6e8f74':'8A9299','6e9476':'8A9299','4a6b50':'4A5157','a9cdb2':'C9CFD3','3e6b4e':'4A5157','a9d4b5':'C9CFD3','f1f4ef':'F3F5F6','8d9690':'8A9299','8a9a90':'A3ADB4','f2d592':'CBFF63','ebcb82':'DFE4E7','52b788':'8A9299'}
RGB2 = {'247,248,245':'243,245,246','232,173,56':'185,255,46','244,185,66':'185,255,46','8,22,16':'11,12,14','16,43,32':'23,26,29','16,26,51':'23,26,29','11,32,24':'15,17,19','33,96,68':'23,26,29','242,197,102':'203,255,99','82,183,136':'138,146,153'}
NAMES = [('--dl-forest-2','--dl-graphite-2'),('--dl-forest','--dl-graphite'),('--dl-on-forest','--dl-on-dark'),('--dl-green-press','--dl-action-press'),('--dl-green-tint','--dl-tint'),('--dl-green','--dl-action'),('--dl-gold-press','--dl-pop-press'),('--dl-gold-tint','--dl-cue'),('--dl-gold','--dl-pop')]

def colors(s):
    s = re.sub(r'#([0-9a-fA-F]{6})(?![0-9a-fA-F])', lambda m: '#' + HEX[m.group(1).lower()].upper() if m.group(1).lower() in HEX else m.group(0), s)
    s = re.sub(r'(%23)([0-9a-fA-F]{6})(?![0-9a-fA-F])', lambda m: '%23' + HEX[m.group(2).lower()].upper() if m.group(2).lower() in HEX else m.group(0), s)
    def rgb(m):
        k = re.sub(r'\s', '', m.group(2))
        return m.group(1) + (RGB[k] if k in RGB else m.group(2))
    s = re.sub(r'(rgba?\()(\s*\d+\s*,\s*\d+\s*,\s*\d+)', rgb, s)
    for a, b in NAMES:
        s = re.sub(re.escape(a) + r'(?![\w-])', b, s)
    s = re.sub(r'(#|%23)([0-9a-fA-F]{6})(?![0-9a-fA-F])', lambda m: m.group(1) + HEX2.get(m.group(2).lower(), m.group(2)), s)
    return re.sub(r'(rgba?\()(\s*\d+\s*,\s*\d+\s*,\s*\d+)', lambda m: m.group(1) + RGB2.get(re.sub(r'\s', '', m.group(2)), m.group(2)), s)

FONT_LINK = re.compile(r'\n?<link href="https://fonts\.googleapis\.com/css2[^>]*>|\n?<link rel="preconnect" href="https://fonts\.(?:googleapis|gstatic)\.com"[^>]*>')
def fonts(s):
    q = r"""(?:(?P<q>\\?["'])%s(?P=q)|%s)"""
    lora = r"""(?:\s*,\s*(?:\\?["'])?Lora(?:\\?["'])?(?=\s*,))?"""
    def swap(name, new, tail):
        def f(m):
            k = m.group('q') or ''
            return k + new + k + tail
        return f
    s = re.sub((q % (('Playfair Display',) * 2)) + lora + r'\s*,\s*(?:Georgia\s*,\s*)?serif', swap('', 'Geist', ',sans-serif'), s)
    s = re.sub((q % (('JetBrains Mono',) * 2)) + r'\s*,\s*(?:ui-monospace\s*,\s*)?monospace', swap('', 'Geist', ',system-ui,sans-serif'), s)
    s = re.sub(r"(\\?[\"']?)Barlow Semi Condensed\1\s*,\s*Inter", 'Geist', s)
    return s

def css(s):
    """Inside style rules only."""
    s = re.sub(r'[ \t]*text-transform:\s*uppercase\s*;?', '', s)
    s = re.sub(r'letter-spacing:\s*0?\.(?:0[4-9]|[1-9])\d*em\s*;?', '', s)
    s = re.sub(r'font-style:\s*italic\s*;?', '', s)
    s = re.sub(r'font-size:\s*(0?\.\d+)rem', lambda m: 'font-size:0.8125rem' if float(m.group(1)) < 0.81 else m.group(0), s)
    s = re.sub(r'font-size:\s*(9|1[0-2])(\.\d+)?px', 'font-size:13px', s)
    # one card shape: no colored side bars, no pills
    s = re.sub(r'border-(?:left|top):\s*[2-6]px solid (?:var\(--(?:gold|fill|gold-light|gold-dark)\)|#B9FF2E)\s*;?', '', s)
    s = re.sub(r'border-radius:\s*(?:0 \d+px \d+px 0|4px 14px 14px 4px)', 'border-radius:12px', s)
    s = re.sub(r'border-radius:\s*999px', 'border-radius:10px', s)
    # text on an action fill always uses the matching ink
    s = re.sub(r'(background:\s*var\(--fill\)[^}]*?[;\s{])color:\s*(?:var\(--(?:forest|bg|forest-deep|brand-forest)\)|#171A1D)', r'\1color:var(--on-fill)', s)
    return s

def restyle(f, s):
    s = fonts(colors(s))
    if f.endswith('.css') or f.endswith('.js'):
        return css(s)
    if f.endswith('.html'):
        # the shared head block (check_site.py --fix) loads the fonts, so drop any other font link
        parts = re.split(r'(<!-- dl:head -->.*?<!-- /dl:head -->)', s, flags=re.S)
        s = ''.join(x if x.startswith('<!-- dl:head') else FONT_LINK.sub('', x) for x in parts)
        s = re.sub(r'(<style[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + css(m.group(2)) + m.group(3), s, flags=re.S)
        s = re.sub(r'<em style="[^"]*">', '<em>', s)
    # inline style attributes, in pages and in markup that scripts write
    s = re.sub(r'(style=")([^"<>]*)(")', lambda m: m.group(1) + css(m.group(2)).strip() + m.group(3), s)
    s = s.replace(' style=""', '')
    return s

if __name__ == '__main__':
    files = sys.argv[1:] or sorted(glob.glob('*.html') + glob.glob('articles/*.html') + glob.glob('js/*.js') + glob.glob('css/*.css'))
    n = 0
    for f in files:
        if f == 'css/tokens.css':
            continue
        old = open(f, encoding='utf-8').read()
        new = restyle(f, old)
        if new != old:
            open(f, 'w', encoding='utf-8').write(new)
            n += 1
    print(f'restyled {n} of {len(files)} files')
