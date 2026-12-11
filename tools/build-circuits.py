"""按 Fritzing 元件的真实引脚坐标排布电路，生成 data/circuits.js。

坐标约定：所有 placement 用「元素左上角 + 缩放 + 可选水平翻转」描述，
引脚位置由元件 viewBox 里的 connectorNpin 坐标换算得到，避免手算出错。
"""
import re
import os
import json

SRC = r'E:\aduino\assets\parts\src'
OUT = r'E:\aduino\data\circuits.js'

# ── 元件：viewBox 尺寸 + 引脚（局部坐标，单位同 viewBox） ────────────────
PARTS = {
    'led_red': dict(vb=(21.467, 40.565), pins={'anode': (6.29, 35.81), 'cathode': (16.29, 35.81)}),
    'r220':    dict(vb=(42.917, 9.71),   pins={'a': (1.0, 4.09), 'b': (41.92, 4.09)}),
    'r10k':    dict(vb=(42.917, 9.71),   pins={'a': (1.0, 4.09), 'b': (41.92, 4.09)}),
    'button':  dict(vb=(24.518, 33.002),
                    pins={'lt': (2.11, 2.13), 'lb': (2.11, 30.88),
                          'rt': (22.11, 2.13), 'rb': (22.11, 30.88)}),
    'ldr':     dict(vb=(24.328, 10.932), pins={'a': (0.78, 4.78), 'b': (22.39, 4.78)}),
}

COLORS = {'5v': '#e5484d', 'gnd': '#3b4652', 'sig': '#2f6fd0', 'sig2': '#2f9e44', 'sig3': '#e8590c'}

_cache = {}


def art_body(name):
    """读 SVG，去掉外层 svg 标签，给所有 id 加前缀，返回内部标记。"""
    if name in _cache:
        return _cache[name]
    s = open(os.path.join(SRC, name + '.svg'), encoding='utf-8').read()
    m = re.match(r'^.*?<svg[^>]*>(.*)</svg>\s*$', s, re.S)
    body = m.group(1)
    for i in sorted(set(re.findall(r'id="([^"]+)"', body)), key=len, reverse=True):
        body = body.replace('id="%s"' % i, 'id="fa_%s_%s"' % (name, i))
        body = body.replace('url(#%s)' % i, 'url(#fa_%s_%s)' % (name, i))
        body = body.replace('href="#%s"' % i, 'href="#fa_%s_%s"' % (name, i))
    body = re.sub(r'\s+', ' ', body).strip()
    _cache[name] = body
    return body


def place(name, at, scale, flip=False):
    """返回 (svg 标记, 引脚→场景坐标 的字典)"""
    spec = PARTS[name]
    w, h = spec['vb']
    x0, y0 = at
    pins = {}
    for k, (px, py) in spec['pins'].items():
        if flip:
            px = w - px
        pins[k] = (round(x0 + px * scale, 2), round(y0 + py * scale, 2))
    inner = art_body(name)
    if flip:
        inner = ('<g transform="translate(%s,0) scale(-1,1)">%s</g>' % (w, inner))
    svg = ('<svg x="%s" y="%s" width="%s" height="%s" viewBox="0 0 %s %s" '
           'preserveAspectRatio="xMidYMid meet">%s</svg>'
           % (x0, y0, round(w * scale, 2), round(h * scale, 2), w, h, inner))
    return svg, pins


def wire(wid, color, pts):
    d = 'M' + ' '.join('%s %s' % (round(x, 1), round(y, 1)) for x, y in pts)
    d = d.replace(' ', ' ', 1)
    # 折成 Mx y Lx y Lx y
    segs = ['M%s %s' % (pts[0][0], pts[0][1])] + ['L%s %s' % (x, y) for x, y in pts[1:]]
    return '<g id="%s" class="el wire" style="--c:%s"><path d="%s"/></g>' % (wid, COLORS[color], ' '.join(segs))


BOARD = '''
<g class="board">
  <rect x="790" y="40" width="150" height="260" rx="8"/>
  <rect class="usb" x="846" y="26" width="46" height="18" rx="2"/>
  <circle class="hole" cx="806" cy="58" r="3"/>
  <circle class="hole" cx="924" cy="58" r="3"/>
  <circle class="hole" cx="806" cy="282" r="3"/>
  <circle class="hole" cx="924" cy="282" r="3"/>
  <text class="board-label" x="928" y="172" transform="rotate(-90 928 172)">ARDUINO UNO R3</text>
</g>'''


def pin_block(pid, x, y, label, part='uno'):
    return ('<g id="%s" class="el pin" data-part="%s">'
            '<line x1="%s" y1="%s" x2="790" y2="%s"/><circle cx="%s" cy="%s" r="4"/>'
            '<text x="800" y="%s">%s</text></g>'
            % (pid, part, x, y, y, x, y, y + 5, label))


def build_blink():
    led_svg, led = place('led_red', (410, 66), 2.4, flip=True)
    r_svg, r = place('r220', (180, 130), 2.5)
    a, k = led['anode'], led['cathode']
    g = [
        wire('e1', 'sig2', [(770, 110), (760, 110), (760, a[1]), (a[0], a[1])]),
        wire('e2', 'sig3', [(k[0], k[1]), (r['b'][0], k[1]), (r['b'][0], r['b'][1])]),
        wire('e3', 'gnd', [(r['a'][0], r['a'][1]), (r['a'][0], 250), (770, 250)]),
        '<g id="c_led" class="el part" data-part="led_red">%s<text class="tag" x="420" y="176" text-anchor="middle">LED</text></g>' % led_svg,
        '<g id="c_r220" class="el part" data-part="r220">%s<text class="tag" x="245" y="176" text-anchor="middle">220Ω</text></g>' % r_svg,
        pin_block('c_D9', 770, 110, 'D9'),
        pin_block('c_gnd', 770, 250, 'GND'),
    ]
    return BOARD + '\n' + '\n'.join(g)


def build_button():
    btn_svg, b = place('button', (286, 52), 2.2)
    r10_svg, r10 = place('r10k', (140, 190), 2.3)
    led_svg, led = place('led_red', (500, 158), 2.0, flip=True)
    r2_svg, r2 = place('r220', (370, 226), 2.2)
    a, k = led['anode'], led['cathode']
    g = [
        wire('e_5v', '5v', [(770, 90), (372, 90), (372, b['rt'][1]), (b['rt'][0], b['rt'][1])]),
        wire('e_btn_d2', 'sig', [(770, 150), (372, 150), (372, b['rb'][1]), (b['rb'][0], b['rb'][1])]),
        wire('e_btn_down', 'sig3', [(b['lb'][0], b['lb'][1]), (r10['b'][0], b['lb'][1]), (r10['b'][0], r10['b'][1])]),
        wire('e_gnd', 'gnd', [(r10['a'][0], r10['a'][1]), (r10['a'][0], 300), (760, 300), (760, 280), (770, 280)]),
        wire('e_led_1', 'sig2', [(770, 210), (690, 210), (690, a[1]), (a[0], a[1])]),
        wire('e_led_2', 'sig2', [(k[0], k[1]), (k[0], r2['b'][1]), (r2['b'][0], r2['b'][1])]),
        wire('e_led_3', 'gnd', [(r2['a'][0], r2['a'][1]), (r2['a'][0], 300), (760, 300)]),
        '<g id="c_button" class="el part" data-part="button">%s</g>' % btn_svg,
        '<g id="c_r10k" class="el part" data-part="r10k">%s<text class="tag" x="192" y="192" text-anchor="middle">10k</text></g>' % r10_svg,
        '<g id="c_led" class="el part" data-part="led_red">%s</g>' % led_svg,
        '<g id="c_r220" class="el part" data-part="r220">%s<text class="tag" x="432" y="236" text-anchor="middle">220Ω</text></g>' % r2_svg,
        pin_block('c_5v', 770, 90, '5V'),
        pin_block('c_D2', 770, 150, 'D2'),
        pin_block('c_D9', 770, 210, 'D9'),
        pin_block('c_gnd', 770, 280, 'GND'),
    ]
    return BOARD + '\n' + '\n'.join(g)


def build_ldr():
    ldr_svg, l = place('ldr', (240, 110), 2.5)
    r10_svg, r10 = place('r10k', (140, 190), 2.3)
    led_svg, led = place('led_red', (500, 158), 2.0, flip=True)
    r2_svg, r2 = place('r220', (370, 226), 2.2)
    a, k = led['anode'], led['cathode']
    g = [
        wire('e_5v', '5v', [(770, 80), (230, 80), (230, l['a'][1]), (l['a'][0], l['a'][1])]),
        wire('e_a0', 'sig', [(l['b'][0], l['b'][1]), (l['b'][0], 204.2), (r10['b'][0], 204.2)]),
        wire('e_a0_tap', 'sig', [(l['b'][0], 160), (770, 160)]),
        wire('e_gnd', 'gnd', [(r10['a'][0], r10['a'][1]), (r10['a'][0], 300), (760, 300), (760, 280), (770, 280)]),
        wire('e_led_1', 'sig2', [(770, 210), (690, 210), (690, a[1]), (a[0], a[1])]),
        wire('e_led_2', 'sig2', [(k[0], k[1]), (k[0], r2['b'][1]), (r2['b'][0], r2['b'][1])]),
        wire('e_led_3', 'gnd', [(r2['a'][0], r2['a'][1]), (r2['a'][0], 300), (760, 300)]),
        '<g id="c_ldr" class="el part" data-part="ldr">%s<text class="tag" x="274" y="112" text-anchor="middle">光敏</text></g>' % ldr_svg,
        '<g id="c_r10k" class="el part" data-part="r10k">%s<text class="tag" x="192" y="226" text-anchor="middle">10k</text></g>' % r10_svg,
        '<g id="c_led" class="el part" data-part="led_red">%s</g>' % led_svg,
        '<g id="c_r220" class="el part" data-part="r220">%s<text class="tag" x="432" y="236" text-anchor="middle">220Ω</text></g>' % r2_svg,
        pin_block('c_5v', 770, 80, '5V'),
        pin_block('c_A0', 770, 160, 'A0'),
        pin_block('c_D9', 770, 210, 'D9'),
        pin_block('c_gnd', 770, 280, 'GND'),
    ]
    return BOARD + '\n' + '\n'.join(g)


CIRCUITS = {
    'blink_led': build_blink(),
    'button_led': build_button(),
    'ldr_led': build_ldr(),
}

lines = ['/* 由 tools/build-circuits.py 生成：真实元件 + 真实引脚连线。不要手改。 */',
         'window.CIRCUITS = {']
for k, v in CIRCUITS.items():
    lines.append('  %s: %s,' % (k, json.dumps(v, ensure_ascii=False)))
lines.append('};')
open(OUT, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print('written', OUT, os.path.getsize(OUT) // 1024, 'KB')
