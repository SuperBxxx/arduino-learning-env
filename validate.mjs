#!/usr/bin/env node
/* 数据断言：三个断言 + 若干体检
 *   1. 区间越界：任何 code 行归属的 step 必须存在
 *   2. 无归属行：只统计报告，不阻断（声明、括号本来就不属于某一步）
 *   3. 一行多归属：code[].s 每行只能一个 step，天然成立；这里反查步骤是否拿到不连续的行
 * 用法：node validate.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const file = path.join(ROOT, 'data', 'projects.js');
const src = fs.readFileSync(file, 'utf8');

const win = {};
const artFile = path.join(ROOT, 'data', 'circuits.js');
new Function('window', fs.readFileSync(artFile, 'utf8'))(win);
new Function('window', src)(win);
const { PARTS, PROJECTS } = win;

const errors = [];
const warns = [];
const infos = [];
const err = (m) => errors.push(m);
const warn = (m) => warns.push(m);
const info = (m) => infos.push(m);

const stepIds = new Set();
let nSteps = 0;
let nLines = 0;
let nEls = 0;

if (!PARTS || !PROJECTS) err('projects.js 没有导出 PARTS / PROJECTS');

for (const [pid, p] of Object.entries(PROJECTS)) {
  const at = (m) => err(`[${pid}] ${m}`);

  for (const k of ['id', 'title', 'pitch', 'feel', 'parts', 'steps', 'code', 'circuit']) {
    if (!p[k]) at(`缺少字段 ${k}`);
  }
  if (p.id !== pid) at(`id 字段(${p.id})与键名(${pid})不一致`);
  if (!p.circuit?.svg || !p.circuit?.elements) {
    at('circuit 需要 svg 和 elements');
    continue;
  }

  /* 1. 步骤 */
  const ids = new Set();
  p.steps.forEach((s, i) => {
    nSteps++;
    if (!s.id) at(`第 ${i + 1} 步没有 id`);
    if (ids.has(s.id)) at(`步骤 id 重复：${s.id}`);
    ids.add(s.id);
    if (!s.text || s.text.length < 6) at(`步骤 ${s.id} 的文案太短`);
    if (!Array.isArray(s.circuit)) at(`步骤 ${s.id} 的 circuit 不是数组`);
  });

  /* 2. 电路元素 */
  const elIds = new Set();
  p.circuit.elements.forEach((e) => {
    nEls++;
    if (elIds.has(e.id)) at(`电路元素 id 重复：${e.id}`);
    elIds.add(e.id);
    const cnt = (p.circuit.svg.match(new RegExp(`id="${e.id}"`, 'g')) || []).length;
    if (cnt === 0) at(`元素 ${e.id} 在 svg 里找不到`);
    if (cnt > 1) at(`元素 ${e.id} 在 svg 里出现 ${cnt} 次`);
    if (e.part && !PARTS[e.part]) at(`元素 ${e.id} 指向不存在的部件 ${e.part}`);
  });

  /* svg 里出现的 id 也必须登记，防止手写时打错 */
  for (const m of p.circuit.svg.matchAll(/id="([^"]+)"/g)) {
    if (m[1].startsWith('fa_')) continue; // 元件插画内部的 id，不参与绑定
    if (!elIds.has(m[1])) at(`svg 里的 id="${m[1]}" 没有登记在 elements 里`);
  }

  const used = new Set();
  p.steps.forEach((s) => {
    s.circuit.forEach((id) => {
      if (!elIds.has(id)) at(`步骤 ${s.id} 引用了不存在的电路元素 ${id}`);
      used.add(id);
    });
    if (!s.circuit.length) at(`步骤 ${s.id} 没有任何电路元素`);
  });
  for (const e of p.circuit.elements) {
    if (!used.has(e.id)) warn(`[${pid}] 元素 ${e.id} 没有被任何步骤引用`);
  }

  /* 3. 代码行归属 */
  const lineOfStep = {};
  const unowned = [];
  p.code.forEach((ln, i) => {
    nLines++;
    if (typeof ln.t !== 'string') at(`第 ${i + 1} 行代码不是字符串`);
    if (!('s' in ln)) at(`第 ${i + 1} 行缺 s 字段（null 表示不属于任何步骤）`);
    const s = ln.s;
    if (s === null || s === undefined) {
      unowned.push(i + 1);
      return;
    }
    if (!ids.has(s)) at(`第 ${i + 1} 行归属到不存在的步骤 ${s}`);
    (lineOfStep[s] = lineOfStep[s] || []).push(i + 1);
  });

  /* 每个步骤：要么有代码，要么有电路；两边都空的步骤没有意义 */
  p.steps.forEach((s) => {
    const lines = lineOfStep[s.id] || [];
    if (!lines.length && !s.circuit.length) at(`步骤 ${s.id} 既没有代码也没有电路`);
    if (!lines.length && s.circuit.length) {
      /* 纯接线步骤：合法，但记一笔 */
      return;
    }
    const runs = [];
    lines.forEach((n) => {
      const last = runs[runs.length - 1];
      if (last && n === last[1] + 1) last[1] = n;
      else runs.push([n, n]);
    });
    if (runs.length > 1) {
      warn(`[${pid}] 步骤 ${s.id} 的代码行不连续：${lines.join(', ')}`);
    }
  });

  if (unowned.length) {
    info(`[${pid}] ${unowned.length} 行代码不属于任何步骤（声明、括号）：${unowned.join(', ')}`);
  }

  /* 参数一致性：一个数字只能有一个来源 */
  if (p.param) {
    const key = p.param.key;
    const ph = `{{${key}}}`;
    if (!p.code.some((l) => l.t.includes(ph))) at(`参数 ${key} 没出现在代码里`);
    if (!p.steps.some((st) => st.text.includes(ph))) at(`参数 ${key} 没出现在步骤文案里`);
    if (!(p.param.options || []).includes(p.vars && p.vars[key])) {
      at(`参数 ${key} 的默认值不在选项里`);
    }
    /* 任何一处直接写死选项里的数字，就是和参数脱钩了 */
    const nums = (p.param.options || []).join('|');
    const bare = new RegExp(`(^|[^\\w{])(${nums})(?![\\w}])`);
    p.code.forEach((ln, i) => {
      if (!ln.t.includes(ph) && bare.test(ln.t)) {
        at(`代码第 ${i + 1} 行把 ${key} 写死了，应该用 ${ph}`);
      }
    });
    p.steps.forEach((st) => {
      if (!st.text.includes(ph) && bare.test(st.text)) {
        at(`步骤 ${st.id} 把 ${key} 写死了，应该用 ${ph}`);
      }
    });
  }
  for (const k of Object.keys(p.vars || {})) {
    if (!p.param || p.param.key !== k) at(`vars.${k} 没有对应的 param 定义`);
  }

  /* 4. 物料 */
  const seenParts = new Set();
  p.parts.forEach((x, i) => {
    if (!PARTS[x.id]) at(`第 ${i + 1} 个物料 ${x.id} 不在部件库里`);
    if (seenParts.has(x.id)) at(`物料 ${x.id} 重复`);
    seenParts.add(x.id);
    if (!x.role || x.role.length < 4) at(`物料 ${x.id} 缺少 role（在本次搭建里干什么）`);
    if (!Number.isInteger(x.qty) || x.qty < 1) at(`物料 ${x.id} 的 qty 不合法`);
  });
  if (!p.parts.some((x) => x.required)) warn(`[${pid}] 没有任何必需物料`);

  /* 电路里出现、但物料清单里没有的部件 */
  p.circuit.elements.forEach((e) => {
    if (e.part && !seenParts.has(e.part)) {
      at(`电路用到了 ${e.part}，但物料清单里没有`);
    }
  });
}

/* 部件库自查 */
for (const [k, v] of Object.entries(PARTS)) {
  for (const f of ['name', 'spec', 'blurb', 'caution', 'icon']) {
    if (!v[f]) err(`[PARTS.${k}] 缺少 ${f}`);
  }
  if (v.photo && !fs.existsSync(path.join(ROOT, v.photo))) {
    info(`[PARTS.${k}] 图片还没放进去：${v.photo}（页面会退回线稿）`);
  }
}

/* ── 输出 ── */
const line = (s) => process.stdout.write(s + '\n');
line('');
line(`  项目 ${Object.keys(PROJECTS).length} 个 · 步骤 ${nSteps} 步 · 代码 ${nLines} 行 · 电路元素 ${nEls} 个`);
line(`  部件 ${Object.keys(PARTS).length} 种`);
line('');

if (warns.length) {
  line(`  ⚠ ${warns.length} 条提醒`);
  warns.forEach((w) => line('    · ' + w));
  line('');
}

if (infos.length) {
  line(`  · 参考信息`);
  infos.forEach((w) => line('    · ' + w));
  line('');
}

if (errors.length) {
  line(`  ✗ ${errors.length} 个错误`);
  errors.forEach((e) => line('    · ' + e));
  line('');
  process.exit(1);
}

line('  ✓ 三个断言全部通过：绑定表内部一致，没有越界、没有孤立元素。');
line('');
