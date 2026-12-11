/* 应用层：屏幕状态机 + hash 路由 + 会话列表 + 助手悬浮窗
 * 地址栏就是状态：#/           说需求
 *              #/blink_led    方案
 *              #/blink_led/s5 三栏联动，且锁定第 5 步
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const SCREENS = { chat: 'screen-chat', plan: 'screen-plan', work: 'screen-workspace' };
  const LS = 'arduino.sessions.v1';
  const state = { projectId: null, vars: null };

  let mainChat = null;
  let drawerChat = null;
  let sessions = [];
  let currentId = null;

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  /* ── 会话存储 ─────────────────────────────────────── */
  function loadSessions() {
    try {
      const raw = JSON.parse(localStorage.getItem(LS) || '[]');
      sessions = Array.isArray(raw) ? raw : [];
    } catch (e) {
      sessions = [];
    }
  }

  function saveSessions() {
    try {
      localStorage.setItem(LS, JSON.stringify(sessions.slice(0, 12)));
    } catch (e) {
      /* file:// 下可能写不了，忽略即可 */
    }
  }

  function renderSessions() {
    const box = $('session-list');
    if (!sessions.length) {
      box.innerHTML = `<p class="session-empty">${window.t('还没有对话')}</p>`;
      return;
    }
    box.innerHTML = sessions
      .map(
        (s) => `<div class="session-row ${s.id === currentId ? 'on' : ''}">
          <button class="session" data-sid="${s.id}" title="${esc(s.title)}">${esc(s.title)}</button>
          <button class="session-del" data-del="${s.id}" aria-label="删除会话" title="删除">×</button>
        </div>`
      )
      .join('');
  }

  function stashCurrent() {
    if (!currentId) return;
    const s = sessions.find((x) => x.id === currentId);
    if (s) {
      s.html = mainChat.html();
      s.at = Date.now();
    }
    saveSessions();
  }

  function openSession(id) {
    if (id === currentId) return;
    stashCurrent();
    currentId = id;
    const s = sessions.find((x) => x.id === id);
    mainChat.load(s ? s.html : '');
    renderSessions();
  }

  function deleteSession(id) {
    const i = sessions.findIndex((x) => x.id === id);
    if (i < 0) return;
    const wasCurrent = id === currentId;
    sessions.splice(i, 1);
    saveSessions();

    if (wasCurrent) {
      currentId = null;
      mainChat.reset();
      if (sessions.length) openSession(sessions[0].id);
      else renderSessions();
    } else {
      renderSessions();
    }
  }

  function newSession() {
    stashCurrent();
    currentId = null;
    mainChat.reset();
    renderSessions();
    const input = $('chat-main').querySelector('input');
    if (input) input.focus();
  }

  /* ── 屏幕 ─────────────────────────────────────────── */
  function show(name) {
    Object.entries(SCREENS).forEach(([k, id]) => {
      $(id).hidden = k !== name;
    });
    document.body.dataset.screen = name;
    $('btn-agent').hidden = name === 'chat' || !$('drawer').hidden;
    $('btn-restart').hidden = name === 'chat';
  }

  function go(id, vars) {
    state.vars = vars || null;
    const target = '#/' + id;
    if (location.hash === target) route();
    else location.hash = target;
  }

  function workHash(pid) {
    const p = window.PROJECTS[pid];
    if (!p) return null;
    const step =
      document.body.dataset.screen === 'work' && Work.active ? Work.active : p.steps[0].id;
    return '#/' + pid + '/' + step;
  }

  function paintCrumbs() {
    const pid = state.projectId;
    const items = [
      { key: 'chat', label: window.t('说需求'), hash: '#/' },
      { key: 'plan', label: window.t('方案与物件'), hash: pid ? '#/' + pid : null },
      { key: 'work', label: window.t('三栏联动'), hash: pid ? workHash(pid) : null }
    ];
    const here = document.body.dataset.screen;
    $('crumbs').innerHTML = items
      .map((it, i) => {
        const cls = ['crumb', it.key === here ? 'on' : '', it.hash ? '' : 'off'].join(' ');
        const tag = it.hash ? 'button' : 'span';
        const attr = it.hash ? ` data-hash="${it.hash}"` : '';
        const sep = i ? '<span class="sep" aria-hidden="true">›</span>' : '';
        return `${sep}<${tag} class="${cls}"${attr}>${it.label}</${tag}>`;
      })
      .join('');
  }

  function route() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [pid, sid] = raw.split('/');
    const project = pid && window.PROJECTS[pid];

    if (!project) {
      state.projectId = null;
      show('chat');
      paintCrumbs();
      return;
    }

    state.projectId = project.id;
    if (sid) {
      Work.render(project, sid, state.vars);
      show('work');
    } else {
      Parts.render(project, state.vars);
      show('plan');
    }
    paintCrumbs();
  }

  function openDrawer() {
    $('drawer').hidden = false;
    $('btn-agent').hidden = true;
    document.body.classList.add('drawer-open');
    setTimeout(() => $('drawer-chat').querySelector('input').focus(), 50);
  }

  function closeDrawer() {
    $('drawer').hidden = true;
    document.body.classList.remove('drawer-open');
    $('btn-agent').hidden = document.body.dataset.screen === 'chat';
  }

  async function syncLLM() {
    const box = $('llm-status');
    if (!window.LLM) return;
    const ok = await window.LLM.init();
    const info = window.LLM.info || {};
    box.title = ok
      ? '自由对话已连接 · ' + (info.model || 'online') + '（点这里改设置）'
      : '连接模型（' + (info.reason || '未配置') + '）';
    box.setAttribute('aria-label', box.title);
    box.classList.toggle('on', ok);
  }

  async function openCfg() {
    const f = $('cfg-form');
    try {
      const r = await fetch('/api/config');
      const j = await r.json();
      f.base.value = j.base || '';
      f.model.value = j.model || '';
      f.key.value = '';
      f.key.placeholder = j.hasKey ? '已保存，留空则不修改' : 'sk-...';
    } catch (e) {
      f.base.value = 'https://api.deepseek.com/v1';
      f.model.value = 'deepseek-chat';
    }
    $('cfg-err').textContent = '';
    $('cfg-dialog').showModal();
    setTimeout(() => f.key.focus(), 60);
  }

  async function saveCfg(e) {
    e.preventDefault();
    const f = $('cfg-form');
    const err = $('cfg-err');
    err.textContent = '';
    try {
      const r = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base: f.base.value.trim(),
          model: f.model.value.trim(),
          key: f.key.value.trim()
        })
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || '保存失败');
      $('cfg-dialog').close();
      await syncLLM();
    } catch (e2) {
      err.textContent = String(e2.message || e2);
    }
  }

  function applyLang(lang) {
    window.I18N.set(lang);
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    $('btn-lang').textContent = lang === 'en' ? '中' : 'EN';
    window.I18N.localizeStatic();
    if (mainChat) mainChat.refresh();
    if (drawerChat) drawerChat.refresh();
    paintCrumbs();
    route();
    renderSessions();
  }

  const Work = window.Workspace;

  window.App = {
    state,
    go,
    setVars(v) {
      state.vars = v;
      if (state.projectId) Parts.render(window.PROJECTS[state.projectId], v);
    },
    start() {
      loadSessions();

      window.I18N.init();
      const preLang = new URLSearchParams(location.search).get('lang');
      if (preLang === 'en' || preLang === 'zh') window.I18N.set(preLang);
      document.documentElement.lang = window.I18N.lang === 'en' ? 'en' : 'zh-CN';
      $('btn-lang').textContent = window.I18N.lang === 'en' ? '中' : 'EN';
      window.I18N.localizeStatic();


      mainChat = window.Chat.create(
        $('chat-main'),
        {
          onSend(text) {
            if (!currentId) {
              currentId = 's' + Date.now();
              sessions.unshift({
                id: currentId,
                title: text.slice(0, 22),
                html: '',
                at: Date.now()
              });
            }
            renderSessions();
          },
          onChange: () => stashCurrent(),
          onPick: (id, vars) => {
            stashCurrent();
            go(id, vars);
          }
        }
      );

      drawerChat = window.Chat.create(
        $('drawer-chat'),
        {
          onPick: (id, vars) => {
            closeDrawer();
            go(id, vars);
          }
        },
        { placeholder: '换个说法，或补一句' }
      );

      Parts.mount({
        onBuild: () => {
          const p = window.PROJECTS[state.projectId];
          location.hash = '#/' + p.id + '/' + p.steps[0].id;
        },
        onPlan: (id) => go(id, null),
        onParam: (key, val) => {
          const base = state.vars || window.PROJECTS[state.projectId].vars;
          const v = Object.assign({}, base);
          v[key] = val;
          window.App.setVars(v);
        }
      });
      Work.mount();

      $('crumbs').addEventListener('click', (e) => {
        const b = e.target.closest('[data-hash]');
        if (!b) return;
        const h = b.dataset.hash;
        if (location.hash === h) route();
        else location.hash = h;
      });

      $('btn-brand').addEventListener('click', () => {
        if (location.hash === '#/') route();
        else location.hash = '#/';
      });

      $('btn-agent').addEventListener('click', openDrawer);
      $('btn-drawer-close').addEventListener('click', closeDrawer);
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !$('drawer').hidden) closeDrawer();
      });

      $('btn-new').addEventListener('click', newSession);

      $('session-list').addEventListener('click', (e) => {
        const del = e.target.closest('[data-del]');
        if (del) return deleteSession(del.dataset.del);
        const b = e.target.closest('[data-sid]');
        if (b) openSession(b.dataset.sid);
      });

      $('btn-restart').addEventListener('click', () => {
        if (location.hash !== '#/') location.hash = '#/';
        newSession();
      });

      window.addEventListener('hashchange', route);
      if (!location.hash) location.hash = '#/';
      route();

      /* 打开最近一条会话 */
      if (sessions.length) {
        sessions.sort((a, b) => (b.at || 0) - (a.at || 0));
        openSession(sessions[0].id);
      }
      renderSessions();


      $('btn-lang').addEventListener('click', () => {
        applyLang(window.I18N.lang === 'en' ? 'zh' : 'en');
      });

      $('llm-status').addEventListener('click', openCfg);
      $('cfg-cancel').addEventListener('click', () => $('cfg-dialog').close());
      $('cfg-form').addEventListener('submit', saveCfg);
      syncLLM();

      const qs = new URLSearchParams(location.search);
      if (qs.has('drawer')) openDrawer();
      if (qs.has('cfg')) openCfg();
      if (qs.get('ask')) (qs.has('drawer') ? drawerChat : mainChat).ask(qs.get('ask'));
      if (qs.get('switch')) applyLang(qs.get('switch') === 'en' ? 'en' : 'zh');

      /* 蓝图 → 项目：先用手写蓝图跑通链路，之后换成模型返回的蓝图 */
      if (qs.has('demo') && window.DEMO_BP) {
        const which = qs.get('demo');
        const map = { 1: window.DEMO_BP, 2: window.DEMO_BP2, 3: window.DEMO_BP3, 4: window.DEMO_BP4, 5: window.DEMO_BP5 };
        const bp = map[which] || window.DEMO_BP;
        const proj = window.Blueprint.build(bp);
        window.PROJECTS[proj.id] = proj;
        if (!location.hash.includes(proj.id)) location.hash = '#/' + proj.id;
        else route();
      }
    }
  };
})();
