/* 需求 → 蓝图 → 项目
 * 模型只产出「蓝图 JSON」（谁和谁怎么连），几何由 Blueprint.build 算。
 * 模型给的任何东西都要过一遍 check()，不合格就整份丢弃。
 */
(function () {
  const PINS = ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'A0', 'A1', 'A2', 'A3', '5V', '3V3', 'GND'];
  const KNOWN = ['uno', 'led_red', 'r220', 'r10k', 'button', 'ldr'];

  function catalog() {
    return (window.LIBRARY || [])
      .map((p) => p.id + '(' + (p.pinsAll || []).map((q) => q.name || '#' + q.n).join('/') + ')')
      .join('、');
  }

  function systemPrompt(lang) {
    const en = lang === 'en';
    return en
      ? `You generate an Arduino project blueprint. Reply with ONE JSON object and nothing else.

Rules:
- Known parts you may use (pin names in brackets): ${catalog()}. For anything else emit {"id":"x","name":"English name","spec":"...","role":"..."} and it will be drawn as a labelled box.
- Circuit is a netlist: nets[].from / .to are board pins (${PINS.join(', ')}); nets[].via lists the part ids wired in series between them. Use several nets for multi-branch circuits.
- code: one object per line {"t":"  digitalWrite(9, HIGH);","s":"s3"}; s is the step id owning that line, or null.
- Multi-pin parts: write {"id":"pot","in":"leg1","out":"leg2"} inside via to choose which two pins the chain uses, and "tap":{"after":0,"from":"wiper","to":"A0"} to take a third pin out of the chain. Pin names known: pot leg1/wiper/leg2, servo gnd/vcc/pulse, relay A/COIL1/C1/C2/COIL2/B. Use names, not indices, whenever the part is multi-pin.
- steps: {"id":"s1","text":"one sentence","parts":["led_red"],"pins":["D9"]}.
- Only real Uno pins. Keep it to 5-12 steps.

Schema: {"title","pitch","note","parts":[{id,...}],"nets":[{from,to,via}],"code":[{t,s}],"steps":[{id,text,parts,pins}]}`
      : `你是一个 Arduino 教学系统的方案生成器。只输出一个 JSON 对象，不要任何解释。

规则：
- 可用元件（括号里是引脚名）：${catalog()}。其他元件写成 {"id":"x","name":"中文名","spec":"...","role":"..."}，会被画成带名字的方块。
- 电路用网表：nets[].from / .to 是板上引脚（${PINS.join('、')}），nets[].via 是从 from 到 to 依次串起来的元件 id。分支电路拆成多条 nets。
- code：每行 {"t":"  digitalWrite(9, HIGH);","s":"s3"}，s 是这行属于哪一步，不属于写 null。
- 多脚元件：via 里写 {"id":"pot","in":"leg1","out":"leg2"} 指定用哪两个脚；第三个脚用 "tap":{"after":0,"from":"wiper","to":"A0"} 从链上取出来。已知脚名：电位器 leg1/wiper/leg2，舵机 gnd/vcc/pulse，继电器 A/COIL1/C1/C2/COIL2/B。多脚元件一律写名字，不要写序号。
- steps：{"id":"s1","text":"一句话","parts":["led_red"],"pins":["D9"]}。
- 只能用真实存在的 Uno 引脚。控制在 5-12 步。

结构：{"title","pitch","note","parts":[{id,...}],"nets":[{from,to,via}],"code":[{t,s}],"steps":[{id,text,parts,pins}]}`;
  }

  function extractJson(raw) {
    const s = String(raw || '');
    const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/);
    const body = fence ? fence[1] : s;
    const start = body.indexOf('{');
    const end = body.lastIndexOf('}');
    if (start < 0 || end <= start) throw new Error('no json');
    return JSON.parse(body.slice(start, end + 1));
  }

  function check(bp) {
    const bad = (m) => {
      throw new Error('蓝图不合格：' + m);
    };
    if (!bp || typeof bp !== 'object') bad('不是对象');
    if (!Array.isArray(bp.parts) || !bp.parts.length) bad('没有 parts');
    if (!Array.isArray(bp.nets) || !bp.nets.length) bad('没有 nets');
    if (!Array.isArray(bp.steps) || bp.steps.length < 3) bad('steps 太少');

    bp.parts.forEach((p) => {
      if (!p || !p.id) bad('part 缺 id');
      if (!KNOWN.includes(p.id) && !p.name) bad(`自定义元件 ${p.id} 缺 name`);
    });

    bp.nets.forEach((n, i) => {
      if (!PINS.includes(n.from)) bad(`第 ${i + 1} 条网表 from 不是真实引脚：${n.from}`);
      if (!PINS.includes(n.to)) bad(`第 ${i + 1} 条网表 to 不是真实引脚：${n.to}`);
      if (!Array.isArray(n.via) || !n.via.length) bad(`第 ${i + 1} 条网表没有 via`);
      n.via.forEach((v) => {
        const id = typeof v === 'string' ? v : v && v.id;
        if (!id) bad(`第 ${i + 1} 条网表里有空的 via`);
      });
      if (n.tap) {
        if (!n.tap.to || !PINS.includes(n.tap.to)) bad('tap 指向的引脚不存在');
        if (n.tap.from != null && typeof n.tap.from !== 'string' && !Number.isInteger(n.tap.from)) {
          bad('tap.from 必须是引脚序号或名字');
        }
      }
    });

    if (!Array.isArray(bp.code) || bp.code.length < 3) bad('code 太少');
    bp.code.forEach((l, i) => {
      if (typeof l.t !== 'string') bad(`代码第 ${i + 1} 行不是字符串`);
    });

    const ids = bp.steps.map((s) => s.id);
    bp.steps.forEach((s) => {
      if (!s.id || !s.text) bad('step 缺 id 或 text');
      (s.pins || []).forEach((p) => {
        if (!PINS.includes(p)) bad(`步骤 ${s.id} 提到不存在的引脚 ${p}`);
      });
    });

    bp.code.forEach((l) => {
      if (l.s != null && !ids.includes(l.s)) bad(`代码归属到不存在的步骤 ${l.s}`);
    });

    return bp;
  }

  window.Gen = {
    async request(text) {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: systemPrompt(window.I18N && window.I18N.isEn ? 'en' : 'zh') },
            { role: 'user', content: text }
          ]
        })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || '生成失败');
      const bp = check(extractJson(j.text));
      return bp;
    },

    register(bp) {
      const id = 'gen_' + Date.now().toString(36);
      const proj = window.Blueprint.build({ ...bp, id });
      window.PROJECTS[id] = proj;
      return proj;
    },

    /* 给测试用 */
    check,
    extractJson
  };
})();
