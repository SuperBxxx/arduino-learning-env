/* 助手：可挂多处（屏 1 主对话 + 屏 2/3 悬浮窗）
 * 每条消息里的"确认卡"把状态写在 data-* 上，整段 innerHTML 可以存下来再恢复，
 * 恢复后靠事件委托仍然可点。
 */
(function () {
  const PLANS = [
    ['blink_led', '让灯闪'],
    ['button_led', '按一下才亮'],
    ['ldr_led', '天黑自动亮']
  ];

  const WORDS = {
    blink_led: ['闪', '闪烁', '眨', '亮灭', 'blink', '一闪', 'flash'],
    button_led: ['按钮', '按键', '按下', '按一下', '按', '开关', 'button', 'press'],
    ldr_led: ['天黑', '黑', '暗', '光敏', '光', 'ldr', '感应', '自动', 'dark', 'photoresistor']
  };

  const SUGGEST = ['让一颗灯闪起来', '按一下按钮灯才亮', '天黑了自动开灯'];
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const T = (s) => window.t(s);
  const EN = () => window.I18N && window.I18N.isEn;

  function matches(text) {
    const t = text.toLowerCase();
    return PLANS.map(([id]) => ({ id, n: WORDS[id].filter((w) => t.includes(w)).length }))
      .filter((h) => h.n > 0)
      .sort((a, b) => b.n - a.n);
  }

  /* ── 确认卡：完全由 data-* 驱动，便于序列化 ───────────── */
  function cardHtml(head, id, vars) {
    const p = window.PROJECTS[id];
    const param = p.param;
    const planBtns = PLANS.map(
      ([pid, label]) =>
        `<button data-plan="${pid}" class="${pid === id ? 'on' : ''}">${T(label)}</button>`
    ).join('');
    const paramRow = param
      ? `<div class="pick-row"><span class="pl">${T(param.label)}</span><div class="seg">${param.options
          .map(
            (o) =>
              `<button data-val="${o}" class="${o === vars[param.key] ? 'on' : ''}">${o}${
                EN() ? '' : param.unit || ''
              }</button>`
          )
          .join('')}</div></div>`
      : '';

    return `${head}
      <div class="pick-row"><span class="pl">${T('方案')}</span><div class="seg">${planBtns}</div></div>
      ${paramRow}
      <p class="planline">${T('动作')} ${T(p.slots.action)} · ${T('输入')} ${T(p.slots.input)} · ${T(
        '输出'
      )} ${T(p.slots.output)}
        · ${p.parts.length}${EN() ? ' parts' : ' 件物件'} · ${p.steps.length}${EN() ? ' steps' : ' 步'}</p>
      <p class="note">${T('注意')}${EN() ? ': ' : '：'}${T(p.note)}</p>
      <div class="acts">
        <button class="cta" data-go>${T('就用这个，看物件')} <span aria-hidden="true">→</span></button>
      </div>`;
  }

  function headHtml(card) {
    const kind = card.dataset.headKind || 'said';
    const text = card.dataset.headText || '';
    const isEn = EN();

    if (kind === 'picked') {
      const title = T(window.PROJECTS[card.dataset.headPlan].title);
      return `<p class="heard">${isEn ? 'OK, going with: ' : '好，那就这个：'}${title}</p>`;
    }
    if (kind === 'unparsed') {
      return isEn
        ? `<p class="heard">“${esc(text)}” — ${T('这句我没接住。先选一个方向：')}</p>`
        : `<p class="heard">「${esc(text)}」这句我没接住。先选一个方向：</p>`;
    }
    if (kind === 'tie') {
      return isEn
        ? `<p class="heard">“${esc(text)}” — ${T('这个我听不太准，选一个：')}</p>`
        : `<p class="heard">「${esc(text)}」——这个我听不太准，选一个：</p>`;
    }
    return isEn
      ? `<p class="heard">${T('你说的是')} “${esc(text)}”</p>`
      : `<p class="heard">你说的是「${esc(text)}」</p>`;
  }

  function paintCard(card) {
    const id = card.dataset.planId;
    const vars = JSON.parse(card.dataset.vars || '{}');
    card.innerHTML = cardHtml(headHtml(card), id, vars);
  }

  window.Chat = {
    create(host, handlers, opts) {
      const o = opts || {};
      host.innerHTML = `
        <div class="log"></div>
        <form class="composer" autocomplete="off">
          <input type="text" placeholder="${T(o.placeholder || '比如：让一颗灯闪起来')}" aria-label="Describe what you want it to do">
          <button class="primary" type="submit">${T('发送')}</button>
        </form>
        <div class="suggestions">${SUGGEST.map(
          (q) => `<button data-q="${q}">${T(q)}</button>`
        ).join('<span aria-hidden="true">·</span>')}</div>`;

      const log = host.querySelector('.log');
      const form = host.querySelector('form');
      const input = host.querySelector('input');

      function syncEmpty() {
        host.classList.toggle('is-empty', log.children.length === 0);
      }

      function bubble(html, cls) {
        const d = document.createElement('div');
        d.className = 'bubble ' + cls;
        d.innerHTML = html;
        return d;
      }

      function finish() {
        syncEmpty();
        log.scrollTop = log.scrollHeight;
        if (handlers.onChange) handlers.onChange();
      }

      /* 插一张确认卡；forcedId 是用户从话头里点选的方案 */
      function addCard(text, forcedId, shown) {
        const display = shown || text;
        let kind = 'picked';
        let id = forcedId;

        if (!id) {
          const hits = matches(text);
          const top = hits.length ? hits[0].n : 0;
          const tied = hits.filter((h) => h.n === top).map((h) => h.id);

          if (!hits.length) kind = 'unparsed';
          else if (tied.length > 1) kind = 'tie';
          else kind = 'said';

          id = tied[0] || 'blink_led';
        }

        const card = bubble('', 'agent card');
        card.dataset.headKind = kind;
        card.dataset.headText = display;
        card.dataset.headPlan = id;
        card.dataset.planId = id;
        card.dataset.vars = JSON.stringify(window.PROJECTS[id].vars);
        paintCard(card);
        log.appendChild(card);
        finish();
      }

      const history = [];

      async function ask(text, shown) {
        const said = shown || text;
        log.appendChild(bubble(esc(said), 'me'));
        if (handlers.onSend) handlers.onSend(said);

        /* 没有现成模板、又接了模型：让它现场设计一个方案 */
        if (window.LLM && window.LLM.ready && window.Gen && !matches(text).length && !shown) {
          const ph = bubble('<p class="thinking">正在设计方案…</p>', 'agent');
          log.appendChild(ph);
          syncEmpty();
          log.scrollTop = log.scrollHeight;
          try {
            const bp = await window.Gen.request(text);
            ph.remove();
            const proj = window.Gen.register(bp);
            addCard(text, proj.id, said);
            return;
          } catch (e) {
            ph.remove();
            /* 生成失败就退回普通对话，不让用户卡住 */
          }
        }

        /* 连上云端模型就走自由对话 */
        if (window.LLM && window.LLM.ready) {
          const ph = bubble('<p class="thinking">正在想…</p>', 'agent');
          log.appendChild(ph);
          syncEmpty();
          log.scrollTop = log.scrollHeight;
          try {
            const reply = await window.LLM.chat(history.concat([{ role: 'user', content: text }]));
            history.push({ role: 'user', content: text }, { role: 'assistant', content: reply });
            ph.innerHTML = window.LLM.toHtml(reply) + window.LLM.chipsHtml();
            finish();
          } catch (e) {
            ph.remove();
            log.appendChild(
              bubble(`<p class="heard">模型没接上：${esc(e.message)}</p><p>先用现成的。</p>`, 'agent')
            );
            addCard(text, null, said);
          }
          return;
        }

        /* 没连上：手写规则应答 */
        const talked = window.Talk && window.Talk.reply(text);
        if (talked) {
          log.appendChild(bubble(talked, 'agent'));
          finish();
          return;
        }

        addCard(text, null, said);
      }

      /* 事件委托：恢复历史消息后依然有效 */
      log.addEventListener('click', (e) => {
        const pick = e.target.closest('[data-plan-pick]');
        if (pick) {
          addCard('', pick.dataset.planPick);
          return;
        }

        const card = e.target.closest('.card');
        if (!card) return;

        const plan = e.target.closest('[data-plan]');
        if (plan) {
          card.dataset.planId = plan.dataset.plan;
          card.dataset.vars = JSON.stringify(window.PROJECTS[plan.dataset.plan].vars);
          paintCard(card);
          if (handlers.onChange) handlers.onChange();
          return;
        }
        const val = e.target.closest('[data-val]');
        if (val) {
          const p = window.PROJECTS[card.dataset.planId];
          const vars = JSON.parse(card.dataset.vars || '{}');
          vars[p.param.key] = Number(val.dataset.val);
          card.dataset.vars = JSON.stringify(vars);
          paintCard(card);
          if (handlers.onChange) handlers.onChange();
          return;
        }
        if (e.target.closest('[data-go]')) {
          if (handlers.onPick) handlers.onPick(card.dataset.planId, JSON.parse(card.dataset.vars));
        }
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        input.value = '';
        ask(text);
      });

      host.querySelector('.suggestions').addEventListener('click', (e) => {
        const b = e.target.closest('[data-q]');
        if (b) ask(b.dataset.q, T(b.dataset.q));
      });

      syncEmpty();

      const submitBtn = form.querySelector('button');

      function refresh() {
        input.placeholder = T(o.placeholder || '比如：让一颗灯闪起来');
        submitBtn.textContent = T('发送');
        host.querySelectorAll('.suggestions [data-q]').forEach((b) => {
          b.textContent = T(b.dataset.q);
        });
        log.querySelectorAll('.card').forEach(paintCard);
      }

      return {
        ask,
        refresh,
        html: () => log.innerHTML,
        load(html) {
          log.innerHTML = html || '';
          syncEmpty();
          log.scrollTop = log.scrollHeight;
        },
        reset() {
          log.innerHTML = '';
          input.value = '';
          syncEmpty();
        },
        syncEmpty
      };
    }
  };
})();
