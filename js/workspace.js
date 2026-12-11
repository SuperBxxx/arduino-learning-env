/* 屏 3：三栏联动
 * 唯一状态 active，三个面板都只是它的投影——面板自己不存状态，也就不会互相打架。
 */
(function () {
  const S = { project: null, active: null, source: null, lineOf: {}, stepOf: {}, els: {}, vars: {} };
  const T = (x) => window.t(x);
  const EN = () => window.I18N && window.I18N.isEn;
  const q = (id) => document.getElementById(id);

  /* ── 由 code[].s 反推每个步骤占哪些行，不再手数区间 ── */
  function indexCode(project) {
    const stepOf = [];
    const lineOf = {};
    project.code.forEach((ln, i) => {
      stepOf[i] = ln.s || null;
      if (ln.s) (lineOf[ln.s] = lineOf[ln.s] || []).push(i + 1);
    });
    return { stepOf, lineOf };
  }

  function fmtRanges(nums) {
    if (!nums || !nums.length) return '';
    const runs = [];
    nums.forEach((n) => {
      const last = runs[runs.length - 1];
      if (last && n === last[1] + 1) last[1] = n;
      else runs.push([n, n]);
    });
    return (
      (window.I18N && window.I18N.isEn ? 'line ' : '第 ') +
      runs.map(([a, b]) => (a === b ? a : a + '–' + b)).join(window.I18N && window.I18N.isEn ? ', ' : '、') +
      (window.I18N && window.I18N.isEn ? '' : ' 行')
    );
  }

  /* ── 渲染 ── */
  function renderCircuit(project) {
    const stage = q('circuit-stage');
    const vb = project.circuit.viewBox.split(' ');
    stage.innerHTML =
      `<svg class="stage-svg" viewBox="${project.circuit.viewBox}" preserveAspectRatio="xMidYMid meet"
            role="img" aria-label="电路图：${project.title}">${project.circuit.svg}</svg>`;
    S.els = {};
    project.circuit.elements.forEach((e) => {
      const node = stage.querySelector('#' + CSS.escape(e.id));
      if (!node) return;
      S.els[e.id] = { node, def: e, steps: [] };
      if (e.part) node.setAttribute('data-part', e.part);
    });
    project.steps.forEach((st) => {
      st.circuit.forEach((id) => {
        if (S.els[id]) S.els[id].steps.push(st.id);
      });
    });
    stage.style.setProperty('--vb-ratio', vb[2] / vb[3]);
  }

  function renderSteps(project) {
    q('step-list').innerHTML = project.steps
      .map((st, i) => {
        const lines = S.lineOf[st.id];
        const badge = lines
          ? `<span class="badge">${fmtRanges(lines)}</span>`
          : `<span class="badge wire-only">${T('只接线')}</span>`;
        return `<li class="step" role="option" data-step="${st.id}" aria-selected="false">
          <span class="n">${i + 1}</span>
          <span class="txt">${window.subst(T(st.text), S.vars)}</span>
          ${badge}
        </li>`;
      })
      .join('');
  }

  function renderCode(project) {
    q('code-wrap').innerHTML = project.code
      .map((ln, i) => {
        const n = i + 1;
        const s = ln.s ? ` data-step="${ln.s}"` : '';
        const txt = window.subst(ln.t, S.vars).replace(/&/g, '&amp;').replace(/</g, '&lt;');
        return `<div class="line" role="option" data-line="${n}"${s} aria-selected="false">
          <span class="ln">${n}</span><span class="src">${txt || '&nbsp;'}</span>
        </div>`;
      })
      .join('');
  }

  function footDefault() {
    /* 颜色不是装饰：红=电源、黑=地、其余=信号 */
    q('circuit-foot').innerHTML =
      `<span class="legend"><i style="--c:#e5484d"></i>${T('电源')}</span>` +
      '<span class="legend"><i style="--c:#3b4652"></i>GND</span>' +
      `<span class="legend"><i style="--c:#2f6fd0"></i>${T('信号')}</span>` +
      `<span class="foot-hint">${T('点任意一根线，看它连的是哪一步')}</span>`;
  }

  function footFor(elId) {
    const e = S.els[elId];
    if (!e) return footDefault();
    const part = e.def.part ? window.PARTS[e.def.part] : null;
    const chips = e.steps
      .map((id) => {
        const idx = S.project.steps.findIndex((x) => x.id === id) + 1;
        return `<button class="chip tiny" data-goto="${id}">步骤 ${idx}</button>`;
      })
      .join('');
    q('circuit-foot').innerHTML = `
      <span class="foot-el">${e.def.label}</span>
      ${part ? `<span class="foot-part">${part.name}</span>` : '<span class="foot-part">连线</span>'}
      <span class="foot-hint">${EN() ? 'appears in' : '出现在'}</span>${chips}`;
  }

  /* ── 联动：唯一入口 ── */
  function setActive(stepId, source) {
    if (S.active === stepId && source === S.source) return;
    S.active = stepId;
    S.source = source || null;
    apply();
  }

  function apply() {
    const root = q('screen-workspace');
    const stepId = S.active;
    const step = stepId ? S.project.steps.find((s) => s.id === stepId) : null;
    const circ = step ? new Set(step.circuit) : new Set();
    const lines = stepId ? new Set(S.lineOf[stepId] || []) : new Set();

    root.classList.toggle('has-active', !!stepId);

    Object.entries(S.els).forEach(([id, e]) => {
      e.node.classList.toggle('is-hot', circ.has(id));
    });

    root.querySelectorAll('.step').forEach((li) => {
      const on = li.dataset.step === stepId;
      li.classList.toggle('is-hot', on);
      li.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    root.querySelectorAll('.line').forEach((ln) => {
      const on = lines.has(Number(ln.dataset.line));
      ln.classList.toggle('is-hot', on);
      ln.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    if (stepId && S.source !== 'code') {
      const hot = root.querySelector('.line.is-hot');
      if (hot) hot.scrollIntoView({ block: 'nearest' });
    }
    if (stepId && S.source !== 'steps') {
      const row = root.querySelector('.step.is-hot');
      if (row) row.scrollIntoView({ block: 'nearest' });
    }
  }

  /* ── 键盘：两个列表都是 listbox，↑↓ 移动，Esc 取消 ── */
  function listKeys(container, getItems, getStep) {
    container.addEventListener('keydown', (e) => {
      const items = getItems();
      if (!items.length) return;
      if (e.key === 'Escape') {
        setActive(null, 'esc');
        return;
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();

      let i = items.findIndex((n) => n.classList.contains('kb'));
      if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = items.length - 1;
      else if (i < 0) i = e.key === 'ArrowDown' ? 0 : items.length - 1;
      else i = Math.max(0, Math.min(items.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));

      items.forEach((n) => n.classList.remove('kb'));
      items[i].classList.add('kb');
      container.setAttribute('aria-activedescendant', items[i].id || '');
      setActive(getStep(items[i]), container.id === 'step-list' ? 'steps' : 'code');
    });
  }

  window.Workspace = {
    mount() {
      const stage = q('circuit-stage');

      stage.addEventListener('pointerover', (e) => {
        const g = e.target.closest('.el[id]');
        if (!g || !S.els[g.id]) return;
        footFor(g.id);
        setActive(S.els[g.id].steps[0] || null, 'circuit');
      });
      stage.addEventListener('pointerleave', footDefault);

      q('circuit-foot').addEventListener('click', (e) => {
        const b = e.target.closest('[data-goto]');
        if (b) setActive(b.dataset.goto, 'circuit');
      });

      const stepList = q('step-list');
      stepList.addEventListener('pointerover', (e) => {
        const li = e.target.closest('.step');
        if (li) setActive(li.dataset.step, 'steps');
      });
      stepList.addEventListener('click', (e) => {
        const li = e.target.closest('.step');
        if (li) setActive(li.dataset.step, 'steps');
      });

      const codeWrap = q('code-wrap');
      codeWrap.addEventListener('pointerover', (e) => {
        const ln = e.target.closest('.line');
        if (ln) setActive(ln.dataset.step || null, 'code');
      });
      codeWrap.addEventListener('click', (e) => {
        const ln = e.target.closest('.line');
        if (ln) setActive(ln.dataset.step || null, 'code');
      });

      q('btn-copy').addEventListener('click', () => {
        const text = S.project.code.map((l) => l.t).join('\n');
        navigator.clipboard.writeText(text).then(() => {
          const b = q('btn-copy');
          b.textContent = T('已复制');
          setTimeout(() => (b.textContent = T('复制')), 1200);
        });
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !q('screen-workspace').hidden) setActive(null, 'esc');
      });

      listKeys(stepList, () => [...stepList.querySelectorAll('.step')], (n) => n.dataset.step);
      listKeys(codeWrap, () => [...codeWrap.querySelectorAll('.line')], (n) => n.dataset.step || null);
    },

    render(project, stepId, vars) {
      S.project = project;
      S.vars = vars || project.vars || {};
      const idx = indexCode(project);
      S.stepOf = idx.stepOf;
      S.lineOf = idx.lineOf;
      S.active = null;

      renderCircuit(project);
      renderSteps(project);
      renderCode(project);
      footDefault();

      const list = q('step-list');
      const code = q('code-wrap');
      list.setAttribute('tabindex', '0');
      code.setAttribute('tabindex', '0');

      if (stepId && project.steps.some((s) => s.id === stepId)) {
        setActive(stepId, 'init');
      } else {
        apply();
      }
    },

    setActive,
    get active() {
      return S.active;
    }
  };
})();
