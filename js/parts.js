/* 屏 2：方案与物件
 * 默认全选；未选齐必需物件时底部置灰并提示缺哪一件（提示直接复用 role）。
 */
(function () {
  const S = { project: null, selected: new Set(), vars: {} };
  const T = (x) => window.t(x);
  const EN = () => window.I18N && window.I18N.isEn;
  let H = {};
  let hoverTimer = null;

  const q = (id) => document.getElementById(id);

  function icon(name, cls) {
    return `<svg class="icon ${cls || ''}" viewBox="0 0 64 64" fill="none" stroke="currentColor"
      stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"
      aria-hidden="true">${window.ICONS[name] || ''}</svg>`;
  }

  /* 有 Fritzing 插画就用它，比通用图标准确 */
  function artSvg(id, cls) {
    const a = window.ART && window.ART[id];
    if (!a) return '';
    return `<svg class="${cls || ''}" viewBox="${a.vb}" preserveAspectRatio="xMidYMid meet">${a.body}</svg>`;
  }

  /* 图片是"有就用、没有就退回线稿"，所以 onerror 直接把它摘掉，底下的图标自然露出来 */
  function photo(partId, cls) {
    const p = window.PARTS[partId];
    if (!p.photo) return '';
    return `<img class="${cls || ''}" src="${p.photo}" alt="${p.name}" loading="lazy"
      onerror="this.remove()">`;
  }

  function detailHtml(partId) {
    const p = window.PARTS[partId];
    const inProject = S.project.parts.find((x) => x.id === partId);
    if (!p) return '';
    return `
      <div class="pd">
        <div class="shot">${artSvg(partId, 'part-art big') || icon(p.icon, 'fallback')}${photo(partId, 'shot-img')}</div>
        <div class="pd-title">
          <h3>${T(p.name)}</h3>
          <p class="spec">${T(p.spec)}</p>
        </div>
        <div class="pd-row role"><i>${T('在这次搭建里')}</i><p>${inProject ? T(inProject.role) : '—'}</p></div>
        ${p.blurb ? `<div class="pd-row"><i>${T('一句话')}</i><p>${T(p.blurb)}</p></div>` : ''}
        ${p.caution ? `<div class="pd-row warn"><i>${T('注意')}</i><p>${T(p.caution)}</p></div>` : ''}
      </div>`;
  }

  function emptyDetail() {
    return '<div class="pd-empty"><span>把鼠标停在物件上</span></div>';
  }

  function showDetail(partId, immediate) {
    const box = q('part-detail');
    clearTimeout(hoverTimer);
    const run = () => {
      box.innerHTML = detailHtml(partId);
      box.classList.add('live');
    };
    if (immediate) run();
    else hoverTimer = setTimeout(run, 400);
  }

  function hideDetail() {
    clearTimeout(hoverTimer);
    const box = q('part-detail');
    box.innerHTML = emptyDetail();
    box.classList.remove('live');
  }

  function updateFoot() {
    const missing = S.project.parts
      .filter((p) => p.required && !S.selected.has(p.id))
      .map((p) => window.PARTS[p.id].name);
    const btn = q('btn-build');
    const hint = q('plan-hint');
    if (missing.length) {
      btn.disabled = true;
      hint.innerHTML = `<span class="miss">${T('还差')}${EN() ? ': ' : '：'}${missing
        .map((x) => T(x))
        .join(EN() ? ', ' : '、')}</span>`;
    } else {
      btn.disabled = false;
      hint.innerHTML = `<span class="ok">${T('物件齐了')}${EN() ? ' — ' : '，共 '}${
        S.selected.size
      }${EN() ? ' parts' : ' 件'}</span>`;
    }
  }

  function renderGrid() {
    const grid = q('parts-grid');
    grid.innerHTML = S.project.parts
      .map((p) => {
        const def = window.PARTS[p.id];
        return `<label class="part-card" data-part="${p.id}" tabindex="0">
          <input type="checkbox" ${S.selected.has(p.id) ? 'checked' : ''} data-id="${p.id}">
          <span class="tick" aria-hidden="true"></span>
          <span class="thumb">${artSvg(p.id, 'part-art') || icon(def.icon, 'fallback')}${photo(p.id, 'pthumb')}</span>
          <span class="pname">${T(def.name)}</span>
          <span class="pqty">×${p.qty}</span>
        </label>`;
      })
      .join('');
  }


  /* 屏 2 也可以当场改方案和参数——和助手里那张表单共用同一套状态 */
  const PLANS = [
    ['blink_led', '让灯闪'],
    ['button_led', '按一下才亮'],
    ['ldr_led', '天黑自动亮']
  ];

  function renderControls(project) {
    const isTemplate = ['blink_led', 'button_led', 'ldr_led'].includes(project.id);
    if (!isTemplate) {
      q('plan-controls').innerHTML = '';
      return;
    }
    const p = project.param;
    const v = S.vars;
    q('plan-controls').innerHTML =
      `<div class="pick-row"><span class="pl">${T('方案')}</span><div class="seg">` +
      PLANS.map(
        ([id, label]) =>
          `<button data-plan="${id}" class="${id === project.id ? 'on' : ''}">${T(label)}</button>`
      ).join('') +
      `</div></div>` +
      (p
        ? `<div class="pick-row"><span class="pl">${T(p.label)}</span><div class="seg">` +
          p.options
            .map(
              (o) =>
                `<button data-val="${o}" class="${o === v[p.key] ? 'on' : ''}">${o}${
                  (EN() ? '' : p.unit || '')
                }</button>`
            )
            .join('') +
          `</div></div>`
        : '');
  }

  function renderPreview() {
    const steps = S.project.steps;
    const head = steps.slice(0, 3);
    q('plan-preview').innerHTML =
      head
        .map(
          (s, i) =>
            `<li><span class="n">${i + 1}</span><span>${window.subst(T(s.text), S.vars)}</span></li>`
        )
        .join('') +
      (steps.length > 3
        ? `<li class="more">${
            EN() ? `…${steps.length - 3} more steps on the build screen` : `…还有 ${steps.length - 3} 步，进搭建页再看`
          }</li>`
        : '');
  }

  window.Parts = {
    mount(handlers) {
      H = handlers;
      const grid = q('parts-grid');

      grid.addEventListener('pointerover', (e) => {
        const card = e.target.closest('.part-card');
        if (card) showDetail(card.dataset.part, false);
      });
      grid.addEventListener('pointerout', (e) => {
        const card = e.target.closest('.part-card');
        if (card && !card.contains(e.relatedTarget)) clearTimeout(hoverTimer);
      });
      grid.addEventListener('focusin', (e) => {
        const card = e.target.closest('.part-card');
        if (card) showDetail(card.dataset.part, true);
      });
      grid.addEventListener('change', (e) => {
        const cb = e.target.closest('input[type=checkbox]');
        if (!cb) return;
        if (cb.checked) S.selected.add(cb.dataset.id);
        else S.selected.delete(cb.dataset.id);
        updateFoot();
      });
      grid.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          const card = e.target.closest('.part-card');
          if (!card || e.target.tagName === 'INPUT') return;
          e.preventDefault();
          const cb = card.querySelector('input');
          cb.checked = !cb.checked;
          cb.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });

      q('btn-build').addEventListener('click', () => H.onBuild());

      q('plan-controls').addEventListener('click', (e) => {
        const plan = e.target.closest('[data-plan]');
        if (plan) return H.onPlan(plan.dataset.plan);
        const val = e.target.closest('[data-val]');
        if (val && S.project.param) H.onParam(S.project.param.key, Number(val.dataset.val));
      });
    },

    render(project, vars) {
      S.project = project;
      S.vars = vars || project.vars || {};
      S.selected = new Set(project.parts.map((p) => p.id));

      q('plan-title').textContent = T(project.title);
      q('plan-pitch').textContent = T(project.pitch);

      const sl = project.slots || {};
      q('plan-slots').textContent = `${T('动作')} ${T(sl.action)} · ${T('输入')} ${T(
        sl.input
      )} · ${T('输出')} ${T(sl.output)}`;

      renderControls(project);
      renderPreview();
      renderGrid();
      updateFoot();
      /* 默认就展示第一件，别让详情栏空着——role 那一行是这一屏的教学重点 */
      showDetail(project.parts[0].id, true);
    },

    selected: S.selected
  };
})();
