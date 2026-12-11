/* 自由对话：走本地代理 /api/chat，再由代理去调云端模型。
 * 没连上代理（比如直接双击 open index.html）时 ready = false，
 * 上层就退回手写的规则应答。
 */
(function () {
  const PLANS = [
    ['blink_led', '让灯闪'],
    ['button_led', '按一下才亮'],
    ['ldr_led', '天黑自动亮']
  ];

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  function systemPrompt() {
    const P = window.PROJECTS;
    const list = Object.values(P)
      .map((p) => {
        const parts = p.parts.map((x) => window.PARTS[x.id].name).join('、');
        return `- ${p.title}（${p.id}）：${p.pitch}物件：${parts}；共 ${p.steps.length} 步。`;
      })
      .join('\n');

    if (window.I18N && window.I18N.isEn) {
      return `You are the assistant inside an Arduino learning prototype, helping absolute beginners turn an idea into something they can build.

This prototype only supports three projects:
${list}

Rules:
1. English, conversational, 3-5 sentences, no essays.
2. Only mention parts and pins that exist in those three projects. Never invent models or pin numbers.
3. Out-of-scope requests (sensors, motors, displays, networking): say it isn't supported yet, name what it would need, and point to the closest of the three and why.
4. Never output full code or a circuit diagram. If asked for code, tell them to use the buttons below.
5. If unsure, say so.`;
    }

    return `你在一个 Arduino 教学原型里当助手，陪零基础的学生把想法变成能做的方案。

现在这个原型只支持三个项目：
${list}

回答要求：
1. 用中文，口语，3-5 句，别写成长文。
2. 只讲这三个项目里真实存在的元件和引脚，不要编造型号、引脚号、参数。
3. 超出范围的需求（传感器、电机、屏幕、联网等）：直接说现在做不了，讲清需要什么元件，并指出三个里最接近哪个、为什么。
4. 不要输出完整代码或电路图。用户要代码时，让他点下面的按钮看现成的。
5. 不确定就说不确定。`;
  }

  function toHtml(text) {
    const safe = esc(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    return safe
      .split(/\n{2,}/)
      .map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`)
      .join('');
  }

  function chipsHtml() {
    return `<div class="chips">${PLANS.map(
      ([id, label]) => `<button class="chip" data-plan-pick="${id}">${label}</button>`
    ).join('')}</div>`;
  }

  window.LLM = {
    ready: false,
    info: null,

    async init() {
      try {
        const r = await fetch('/api/health', { cache: 'no-store' });
        if (!r.ok) throw new Error('no proxy');
        this.info = await r.json();
        this.ready = !!this.info.ok;
      } catch (e) {
        this.info = { ok: false, reason: '没连上本地代理' };
        this.ready = false;
      }
      return this.ready;
    },

    async chat(history) {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'system', content: systemPrompt() }].concat(history)
        })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || '请求失败');

      /* 硬边界：模型不往界面里塞代码 */
      const text = String(j.text || '')
        .replace(/```[\s\S]*?```/g, '')
        .trim();
      if (!text) throw new Error('模型只回了代码，已丢弃');
      return text;
    },

    toHtml,
    chipsHtml
  };
})();
