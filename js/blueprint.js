/* 蓝图 → 项目数据（含电路图几何）
 *
 * 模型只输出「谁和谁怎么连」的语义网表，坐标和布线由这里算。
 * 图永远和图一致：元件位置、引脚落点、连线端点都来自同一份数据。
 *
 * 蓝图格式：
 * {
 *   "title": "...", "pitch": "...", "note": "...",
 *   "parts":  [{"id":"led_red"}, {"id":"sensor","name":"温度传感器","spec":"...","role":"..."}],
 *   "nets":   [{"from":"D9","to":"GND","via":["r220","led_red"]}],
 *   "code":   [{"t":"void setup() {","s":null}, ...],
 *   "steps":  [{"id":"s1","text":"...","parts":["led_red"],"code":[1,3]}]
 * }
 */
(function () {
  /* 已知元件的画布尺寸与接线端（与 Fritzing 原始 SVG 一致） */
  /* 尺寸已归一化（92×64 内），pinsAll 是每个接线端在元件内的位置 */
  const GEOM = {
    led_red: { w: 33.9, h: 64, pinY: 56.5, name: 'LED',
      pinsAll: [{ n: 0, x: 9.9, y: 56.5 }, { n: 1, x: 25.7, y: 56.5 }] },
    r220: { w: 91.8, h: 20.8, pinY: 8.8, name: '220Ω',
      pinsAll: [{ n: 0, x: 2.1, y: 8.8 }, { n: 1, x: 89.7, y: 8.8 }] },
    r10k: { w: 91.8, h: 20.8, pinY: 8.8, name: '10kΩ',
      pinsAll: [{ n: 0, x: 2.1, y: 8.8 }, { n: 1, x: 89.7, y: 8.8 }] },
    button: { w: 47.6, h: 64, pinY: 59.9, name: 'button',
      pinsAll: [{ n: 0, x: 4.1, y: 4.1 }, { n: 1, x: 42.9, y: 4.1 },
                { n: 2, x: 4.1, y: 59.9 }, { n: 3, x: 42.9, y: 59.9 }] },
    ldr: { w: 92, h: 41.3, pinY: 18.1, name: 'light sensor',
      pinsAll: [{ n: 0, x: 2.9, y: 18.1 }, { n: 1, x: 84.6, y: 18.1 }] }
  };

  /* 没写 in/out 时的默认方向：按器件定义的极性来，别让二极管装反 */
  const POLARITY = {
    diode: ['anode', 'cathode'],
    led_blue: ['anode', 'cathode'],
    cap: ['+', '-'],
    battery: ['+', '-'],
    rgb_led: ['common anode', 'red cathode'],
    relay: ['COIL1', 'COIL2'],
    pot: ['leg1', 'leg2']
  };

  const BOARD_X = 770;
  const RAIL_RIGHT = 690;
  const GAP = 44;
  const SCALE = 2.2;

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const px = (n) => Math.round(n * 10) / 10;

  function boardMarkup() {
    return `<g class="board">
  <rect x="790" y="40" width="150" height="260" rx="8"/>
  <rect class="usb" x="846" y="26" width="46" height="18" rx="2"/>
  <circle class="hole" cx="806" cy="58" r="3"/>
  <circle class="hole" cx="924" cy="58" r="3"/>
  <circle class="hole" cx="806" cy="282" r="3"/>
  <circle class="hole" cx="924" cy="282" r="3"/>
  <text class="board-label" x="928" y="172" transform="rotate(-90 928 172)">ARDUINO UNO R3</text>
</g>`;
  }

  function boxArt(name, w, h) {
    return `<rect x="0" y="0" width="${w}" height="${h}" rx="5" fill="#fff" stroke="#344054" stroke-width="2"/>
      <text x="${w / 2}" y="${h / 2 + 4}" text-anchor="middle" font-size="11" fill="#344054" stroke="none">${esc(
        name
      )}</text>`;
  }

  /* 未知部件写进 PARTS，界面才画得出来 */
  function ensurePart(p) {
    if (!p || !p.id) return;
    if (window.PARTS[p.id]) return;
    window.PARTS[p.id] = {
      name: p.name || p.id,
      spec: p.spec || '',
      blurb: p.blurb || '',
      caution: p.caution || '',
      icon: 'box'
    };
  }

  function layoutChain(chain, railY, rightEdge) {
    const placed = [];
    let cursor = rightEdge;
    chain.forEach((item) => {
      const known = GEOM[item.id];
      const w = known ? known.w : 74;
      const h = known ? known.h : 36;
      const x = px(cursor - w);
      /* 让元件的接线端落在轨道上，而不是把整个图形居中 */
      const pinOff = known ? known.pinY : h / 2;
      const y = px(railY - pinOff);

      const pins = (known && known.pinsAll && known.pinsAll.length)
        ? known.pinsAll
        : [{ n: 0, x: 0, y: h / 2 }, { n: 1, x: w, y: h / 2 }];
      /* 引脚既可以写序号，也可以写 fzp 里的名字（wiper / COIL1 / pulse…） */
      const pinOf = (v) => {
        if (v == null) return null;
        if (typeof v === 'number') return pins.find((q) => q.n === v) || null;
        const key = String(v).toLowerCase().replace(/[\s_-]/g, '');
        return (
          pins.find(
            (q) => q.name && q.name.toLowerCase().replace(/[\s_-]/g, '') === key
          ) || null
        );
      };
      const at = (v) => {
        const pt = pinOf(v) || pins[0];
        return [px(x + pt.x), px(y + pt.y)];
      };
      const pol = POLARITY[item.id] || [];
      const inPt =
        pinOf(item.in) || pinOf(pol[0]) || pins.reduce((m, q) => (q.x > m.x ? q : m), pins[0]);
      const outPt =
        pinOf(item.out) || pinOf(pol[1]) || pins.reduce((m, q) => (q.x < m.x ? q : m), pins[0]);
      const inIdx = inPt.n;
      const outIdx = outPt.n;

      placed.push({ item, x, y, w, h, pins, at, pinY: railY, right: at(inIdx), left: at(outIdx) });
      cursor = x - GAP;
    });
    return placed;
  }

  function build(bp) {
    const parts = (bp.parts || []).slice();
    parts.forEach(ensurePart);

    const nets = (bp.nets || []).slice();
    const elements = [];
    const svg = [];
    const partEls = {}; // partId → [elementId]
    const placedByPart = {}; // partId → 第一次出现时的几何

    /* 用到哪些板载引脚 */
    const pinNames = [];
    const addPin = (p) => {
      if (p && !pinNames.includes(p)) pinNames.push(p);
    };
    nets.forEach((n) => {
      addPin(n.from);
      addPin(n.to);
      if (n.tap) addPin(n.tap.to);
    });
    const pinY = {};
    const span = pinNames.length > 1 ? Math.min(58, 200 / (pinNames.length - 1)) : 0;
    pinNames.forEach((p, i) => {
      pinY[p] = px(90 + i * span);
    });

    const wire = (id, pts, color) => {
      const d = pts.map((pt, i) => (i ? 'L' : 'M') + px(pt[0]) + ' ' + px(pt[1])).join(' ');
      svg.push(`<g id="${id}" class="el wire" style="--c:${color}"><path d="${d}"/></g>`);
      elements.push({ id, label: 'jumper', part: null });
    };

    nets.forEach((net, ni) => {
      const railY = ni === 0 ? 115 : 272;
      const chain = (net.via || []).map((v) => (typeof v === 'string' ? { id: v } : v));
      const placed = layoutChain(chain, railY, RAIL_RIGHT);

      placed.forEach((slot, i) => {
        const pid = slot.item.id;
        /* 同一件元件只画一次：后面出现的引用同一份几何 */
        if (pid && placedByPart[pid]) {
          slot.view = placedByPart[pid];
          slot.reused = true;
          (partEls[pid] = partEls[pid] || []).push(
            'c_' + pid + '_' + (slot.view.ni) + (slot.view.i)
          );
          return;
        }
        if (pid) placedByPart[pid] = slot;
        slot.ni = ni;
        slot.i = i;
        const id = 'c_' + (pid || 'part') + '_' + ni + i;
        const known = GEOM[pid];
        const art = window.ART && window.ART[pid];
        const inner = art
          ? `<svg x="0" y="0" width="${slot.w}" height="${slot.h}" viewBox="${art.vb}" preserveAspectRatio="xMidYMid meet">${art.body}</svg>`
          : boxArt(slot.item.name || (known && known.name) || pid, slot.w, slot.h);

        svg.push(
          `<g id="${id}" class="el part" transform="translate(${slot.x},${slot.y})">${inner}</g>`
        );
        elements.push({
          id,
          label: slot.item.name || (known && known.name) || pid,
          part: pid
        });
        (partEls[pid] = partEls[pid] || []).push(id);
      });

      const first = placed[0];
      const last = placed[placed.length - 1];
      const geo = (k, side) => (placed[k].view || placed[k])[side];


      if (first) {
        const r = geo(0, 'right');
        wire(
          'w_in_' + ni,
          [
            [BOARD_X, pinY[net.from]],
            [r[0] + 26, pinY[net.from]],
            [r[0] + 26, r[1]],
            r
          ],
          '#e8590c'
        );
      }
      for (let i = 0; i < placed.length - 1; i++) {
        const a = geo(i, 'left');
        const b2 = geo(i + 1, 'right');
        /* 两端不在一条线上就折一下，别拉斜线 */
        const pts = a[1] === b2[1] || a[0] === b2[0] ? [a, b2] : [a, [a[0], b2[1]], b2];
        wire('w_mid_' + ni + '_' + i, pts, '#3b4652');
      }
      if (last) {
        /* 偶数条走上方回流，奇数条走下方，避免两条地线叠在一起 */
        const backY = ni % 2 === 0 ? railY - 46 : railY + 58;
        const l = geo(placed.length - 1, 'left');
        wire(
          'w_out_' + ni,
          [l, [l[0], backY], [BOARD_X, backY], [BOARD_X, pinY[net.to]]],
          '#3b4652'
        );
      }
      if (net.tap && placed[net.tap.after]) {
        const slot = placed[net.tap.after];
        const p = net.tap.from != null ? slot.at(net.tap.from) : slot.left;
        wire('w_tap_' + ni, [p, [p[0], pinY[net.tap.to]], [BOARD_X, pinY[net.tap.to]]], '#2f6fd0');
      }
    });

    pinNames.forEach((p) => {
      const y = pinY[p];
      svg.push(
        `<g id="p_${p.toLowerCase()}" class="el pin" data-part="uno">
  <line x1="${BOARD_X}" y1="${y}" x2="790" y2="${y}"/><circle cx="${BOARD_X}" cy="${y}" r="4"/>
  <text x="800" y="${y + 5}">${esc(p)}</text></g>`
      );
      elements.push({ id: 'p_' + p.toLowerCase(), label: p, part: 'uno' });
    });

    /* 步骤：模型给了就用，并按部件名绑定电路元素；没给就按元件自动生成 */
    let steps = [];
    if (bp.steps && bp.steps.length) {
      steps = bp.steps.map((st, i) => {
        const ids = [];
        (st.parts || []).forEach((pid) => (partEls[pid] || []).forEach((id) => ids.push(id)));
        (st.pins || []).forEach((p) => {
          const pid = 'p_' + String(p).toLowerCase();
          if (elements.some((e) => e.id === pid)) ids.push(pid);
        });
        /* 再带上这一步连的那根线，高亮才完整 */
        return { id: st.id || 's' + (i + 1), text: st.text || '', circuit: ids };
      });
    } else {
      Object.keys(partEls).forEach((pid) => {
        steps.push({
          id: 's' + (steps.length + 1),
          text: 'Connect ' + (partEls[pid] ? pid : '') + ' into the circuit',
          circuit: partEls[pid]
        });
      });
    }

    return {
      id: bp.id || 'generated',
      title: bp.title || 'Untitled plan',
      pitch: bp.pitch || '',
      note: bp.note || '',
      feel: bp.feel || '',
      slots: bp.slots || { action: '—', input: '—', output: '—' },
      params: [],
      param: null,
      vars: {},
      parts: parts.map((p) => ({
        id: p.id,
        qty: p.qty || 1,
        required: p.required !== false,
        role: p.role || ''
      })),
      circuit: { viewBox: '0 0 960 340', elements, svg: boardMarkup() + '\n' + svg.join('\n') },
      code: bp.code || [],
      steps
    };
  }

  /* 把 Fritzing 元件库并进来：补部件信息、插画、几何 */
  (window.LIBRARY || []).forEach((p) => {
    if (window.PARTS && !window.PARTS[p.id]) {
      window.PARTS[p.id] = {
        name: p.zh,
        spec: p.specZh,
        blurb: '',
        caution: '',
        icon: 'box'
      };
    }
    if (window.ART) window.ART[p.id] = { vb: p.vb, body: p.body };
    if (window.I18N && p.en) {
      window.I18N.en[p.zh] = p.en;
      if (p.specEn) window.I18N.en[p.specZh] = p.specEn;
    }
    GEOM[p.id] = { w: p.w, h: p.h, pinY: p.pinY, name: p.zh, pinsAll: p.pinsAll || [] };
  });

  window.Blueprint = { build, GEOM };
})();
