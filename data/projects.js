/* 数据层：部件库 + 三个项目模板
 * 约定：
 *   code[].s        = 该行属于哪个 step（null 表示不属于任何步骤）
 *   steps[].code    = 不写死行号，由 code[].s 反推，避免改代码导致全表错位
 *   steps[].circuit = 电路元素 id 数组，元素必须出现在 circuit.svg 里
 *   circuit.svg     = 手写 SVG，一个可交互元素就是一个 id，与 elements 一一对应
 */

window.PARTS = {
  uno: {
    name: 'Arduino Uno R3',
    spec: 'ATmega328P · 16MHz · 14 个数字引脚 · 6 个模拟输入',
    blurb: '最常用的入门主控板',
    caution: 'USB 供电时不要同时接外部 9V',
    icon: 'uno',
    photo: 'assets/parts/uno.jpg'
  },
  led_red: {
    name: '红色 LED',
    spec: '5mm · 正向压降约 2V · 额定 20mA',
    blurb: '长脚是正极（阳极），短脚是负极',
    caution: '必须串电阻，直接接 5V 会烧掉',
    icon: 'led',
    photo: 'assets/parts/led_red.jpg'
  },
  r220: {
    name: '电阻 220Ω',
    spec: '1/4W 碳膜 · 色环：红红棕金',
    photo: 'assets/parts/r220.jpg',
    blurb: '限制电流，保护 LED',
    caution: '阻值过大会让灯很暗',
    icon: 'resistor'
  },
  r10k: {
    name: '电阻 10kΩ',
    spec: '1/4W 碳膜 · 色环：棕黑橙金',
    photo: 'assets/parts/r10k.jpg',
    blurb: '把悬空的引脚拉到确定的电平',
    caution: '漏了它，按钮没按下时读数是随机的',
    icon: 'resistor'
  },
  button: {
    name: '轻触按钮',
    spec: '四脚 · 常开（按下才通）',
    blurb: '同侧两只脚是通的，跨中缝插最稳',
    caution: '两只脚插在同一侧等于没接',
    icon: 'button',
    photo: 'assets/parts/button.jpg'
  },
  ldr: {
    name: '光敏电阻',
    spec: '亮阻约 10kΩ · 暗阻可达 1MΩ',
    blurb: '光越强，电阻越小',
    caution: '要和一个固定电阻分压，才有可读的电压',
    icon: 'ldr',
    photo: 'assets/parts/ldr.jpg'
  }
};

/* 三块板子画在同一个位置上，坐标体系统一为 960×340 */
const BOARD = `
<g class="board">
  <rect x="790" y="40" width="150" height="260" rx="8"/>
  <rect class="usb" x="846" y="26" width="46" height="18" rx="2"/>
  <circle class="hole" cx="806" cy="58" r="3"/>
  <circle class="hole" cx="924" cy="58" r="3"/>
  <circle class="hole" cx="806" cy="282" r="3"/>
  <circle class="hole" cx="924" cy="282" r="3"/>
  <text class="board-label" x="928" y="172" transform="rotate(-90 928 172)">ARDUINO UNO R3</text>
</g>`;

window.PROJECTS = {
  /* ─────────────────────────── 1. 让灯闪 ─────────────────────────── */
  blink_led: {
    id: 'blink_led',
    title: '让一颗 LED 闪烁',
    pitch: '用 D9 每隔 500 毫秒给 LED 通电一次，灯就闪起来。',
    feel: '数字输出 · digitalWrite',
    slots: { action: '闪', input: '无', output: 'LED' },
    params: [['输出脚', 'D9'], ['供电', 'USB 5V']],
    param: { key: 'ms', label: '闪烁间隔', unit: '毫秒', options: [200, 500, 1000], def: 500 },
    vars: { ms: 500 },
    note: '灯会一直闪，除非断电。',
    parts: [
      { id: 'uno', qty: 1, required: true, role: '读你的代码，按代码改变 D9 的电压' },
      { id: 'led_red', qty: 1, required: true, role: '把电流变成光' },
      { id: 'r220', qty: 1, required: true, role: '把电流压到 LED 能承受的范围' }
    ],
    circuit: {
      viewBox: '170 20 790 320',
      elements: [
        { id: 'c_D9', label: 'D9', part: 'uno' },
        { id: 'c_gnd', label: 'GND', part: 'uno' },
        { id: 'c_led', label: '红色 LED', part: 'led_red' },
        { id: 'c_r220', label: '220Ω', part: 'r220' },
        { id: 'e1', label: '跳线', part: null },
        { id: 'e2', label: '跳线', part: null },
        { id: 'e3', label: '跳线', part: null },
      ],
      svg: window.CIRCUITS['blink_led']
    },
    code: [
      { t: 'void setup() {', s: null },
      { t: '  pinMode(9, OUTPUT);', s: 's5' },
      { t: '}', s: null },
      { t: '', s: null },
      { t: 'void loop() {', s: null },
      { t: '  digitalWrite(9, HIGH);', s: 's6' },
      { t: '  delay({{ms}});', s: 's6' },
      { t: '  digitalWrite(9, LOW);', s: 's7' },
      { t: '  delay({{ms}});', s: 's7' },
      { t: '}', s: null }
    ],
    steps: [
      { id: 's1', text: '把 LED 插到面包板上，长脚和短脚各占一列。', circuit: ['c_led'] },
      { id: 's2', text: '一根跳线，从 LED 长脚那一列连到板子上的 D9 孔。', circuit: ['c_led', 'c_D9', 'e1'] },
      { id: 's3', text: '220Ω 的一头，插在 LED 短脚那一列。', circuit: ['c_led', 'c_r220', 'e2'] },
      { id: 's4', text: '220Ω 的另一头接 GND 孔，回路闭合。', circuit: ['c_r220', 'c_gnd', 'e3'] },
      { id: 's5', text: '在 setup 里把 D9 设为输出，告诉板子这个脚要往外送电压。', circuit: ['c_D9'] },
      { id: 's6', text: 'loop 里给 D9 高电平，电流走完整个回路，灯亮；等 {{ms}} 毫秒。', circuit: ['c_D9', 'c_led', 'e1', 'e2', 'c_r220', 'e3', 'c_gnd'] },
      { id: 's7', text: '再给低电平，灯灭；再等 {{ms}} 毫秒，然后从头开始。', circuit: ['c_D9', 'e1'] }
    ]
  },

  /* ─────────────────────────── 2. 按一下才亮 ─────────────────────────── */
  button_led: {
    id: 'button_led',
    title: '按一下按钮，灯才亮',
    pitch: 'D2 负责读按钮，D9 负责点灯：读到的值原样写给 D9，按下就亮。',
    feel: '数字输入 · digitalRead',
    slots: { action: '按下才亮', input: '按钮', output: 'LED' },
    params: [['读按钮', 'D2'], ['点灯', 'D9'], ['下拉电阻', '10kΩ'], ['检查频率', '每 10 毫秒']],
    param: null,
    vars: {},
    note: '按住才亮，松开就灭，不会锁存。',
    parts: [
      { id: 'uno', qty: 1, required: true, role: '一边读 D2 的电平，一边驱动 D9' },
      { id: 'button', qty: 1, required: true, role: '把"手指按下"变成一次电平变化' },
      { id: 'r10k', qty: 1, required: true, role: '没按下时把 D2 稳稳拉低，读数才不飘' },
      { id: 'led_red', qty: 1, required: true, role: '告诉你按钮被按下了' },
      { id: 'r220', qty: 1, required: true, role: '把电流压到 LED 能承受的范围' }
    ],
    circuit: {
      viewBox: '170 20 790 320',
      elements: [
        { id: 'c_5v', label: '5V', part: 'uno' },
        { id: 'c_D2', label: 'D2', part: 'uno' },
        { id: 'c_D9', label: 'D9', part: 'uno' },
        { id: 'c_gnd', label: 'GND', part: 'uno' },
        { id: 'c_button', label: '轻触按钮', part: 'button' },
        { id: 'c_r10k', label: '10kΩ', part: 'r10k' },
        { id: 'c_led', label: '红色 LED', part: 'led_red' },
        { id: 'c_r220', label: '220Ω', part: 'r220' },
        { id: 'e_5v', label: '跳线', part: null },
        { id: 'e_btn_d2', label: '跳线', part: null },
        { id: 'e_btn_down', label: '跳线', part: null },
        { id: 'e_gnd', label: '跳线', part: null },
        { id: 'e_led_1', label: '跳线', part: null },
        { id: 'e_led_2', label: '跳线', part: null },
        { id: 'e_led_3', label: '跳线', part: null },
      ],
      svg: window.CIRCUITS['button_led']
    },
    code: [
      { t: 'int buttonPin = 2;', s: null },
      { t: 'int ledPin = 9;', s: null },
      { t: '', s: null },
      { t: 'void setup() {', s: null },
      { t: '  pinMode(buttonPin, INPUT);', s: 's7' },
      { t: '  pinMode(ledPin, OUTPUT);', s: 's7' },
      { t: '  Serial.begin(9600);', s: null },
      { t: '}', s: null },
      { t: '', s: null },
      { t: 'void loop() {', s: null },
      { t: '  int pressed = digitalRead(buttonPin);', s: 's8' },
      { t: '  digitalWrite(ledPin, pressed);', s: 's9' },
      { t: '  delay(10);', s: 's10' },
      { t: '}', s: null }
    ],
    steps: [
      { id: 's1', text: '把按钮跨在面包板中缝上，四只脚分在两边。', circuit: ['c_button'] },
      { id: 's2', text: '按钮左边那一列接一根线到 5V 孔。', circuit: ['c_button', 'c_5v', 'e_5v'] },
      { id: 's3', text: '同一个左边那一列，再引一根线往下，接到 10k 电阻的上端。', circuit: ['c_button', 'c_r10k', 'e_btn_down'] },
      { id: 's4', text: '10k 的下端接 GND：没按下时，D2 被稳稳拉低。', circuit: ['c_r10k', 'c_gnd', 'e_gnd'] },
      { id: 's5', text: '还是这个节点，引一根线到 D2。这个脚负责"读"。', circuit: ['c_button', 'c_D2', 'e_btn_d2'] },
      { id: 's6', text: 'LED 和 220Ω 串起来：D9 → 220Ω → LED → GND。', circuit: ['c_led', 'c_r220', 'c_D9', 'c_gnd', 'e_led_1', 'e_led_2', 'e_led_3'] },
      { id: 's7', text: 'setup：D2 设成输入，D9 设成输出。', circuit: ['c_D2', 'c_D9'] },
      { id: 's8', text: 'loop 里先读 D2：按下是 HIGH，松开是 LOW。', circuit: ['c_D2'] },
      { id: 's9', text: '把读到的值原样写给 D9：按下就亮，松开就灭。', circuit: ['c_D9', 'c_led'] },
      { id: 's10', text: '每 10 毫秒读一次，够快，也不会读数抖动。', circuit: ['c_D2'] }
    ]
  },

  /* ─────────────────────────── 3. 天黑了自动亮 ─────────────────────────── */
  ldr_led: {
    id: 'ldr_led',
    title: '天黑了自动开灯',
    pitch: '光敏电阻和 10k 分压，A0 读出电压；低于阈值就当是黑了，点亮 D9。',
    feel: '模拟输入 · analogRead',
    slots: { action: '天黑自动亮', input: '光敏电阻', output: 'LED' },
    params: [['读光', 'A0'], ['检查频率', '每 100 毫秒']],
    param: { key: 'th', label: '阈值', unit: '', options: [200, 400, 600], def: 400 },
    vars: { th: 400 },
    note: '阈值是写死的，换环境要重新调。',
    parts: [
      { id: 'uno', qty: 1, required: true, role: '读 A0 的电压，再驱动 D9' },
      { id: 'ldr', qty: 1, required: true, role: '把"天多黑"变成"电阻多大"' },
      { id: 'r10k', qty: 1, required: true, role: '和光敏电阻分压，把电阻变化变成电压变化' },
      { id: 'led_red', qty: 1, required: true, role: '天黑了替你开灯' },
      { id: 'r220', qty: 1, required: true, role: '把电流压到 LED 能承受的范围' }
    ],
    circuit: {
      viewBox: '170 20 790 320',
      elements: [
        { id: 'c_5v', label: '5V', part: 'uno' },
        { id: 'c_A0', label: 'A0', part: 'uno' },
        { id: 'c_D9', label: 'D9', part: 'uno' },
        { id: 'c_gnd', label: 'GND', part: 'uno' },
        { id: 'c_ldr', label: '光敏电阻', part: 'ldr' },
        { id: 'c_r10k', label: '10kΩ', part: 'r10k' },
        { id: 'c_led', label: '红色 LED', part: 'led_red' },
        { id: 'c_r220', label: '220Ω', part: 'r220' },
        { id: 'e_5v', label: '跳线', part: null },
        { id: 'e_a0', label: '跳线', part: null },
        { id: 'e_a0_tap', label: '跳线', part: null },
        { id: 'e_gnd', label: '跳线', part: null },
        { id: 'e_led_1', label: '跳线', part: null },
        { id: 'e_led_2', label: '跳线', part: null },
        { id: 'e_led_3', label: '跳线', part: null },
      ],
      svg: window.CIRCUITS['ldr_led']
    },
    code: [
      { t: 'int ledPin = 9;', s: null },
      { t: 'int lightPin = A0;', s: null },
      { t: 'int threshold = {{th}};', s: null },
      { t: '', s: null },
      { t: 'void setup() {', s: null },
      { t: '  pinMode(ledPin, OUTPUT);', s: 's5' },
      { t: '  Serial.begin(9600);', s: null },
      { t: '}', s: null },
      { t: '', s: null },
      { t: 'void loop() {', s: null },
      { t: '  int light = analogRead(lightPin);', s: 's6' },
      { t: '  if (light < threshold) {', s: 's7' },
      { t: '    digitalWrite(ledPin, HIGH);', s: 's8' },
      { t: '  } else {', s: null },
      { t: '    digitalWrite(ledPin, LOW);', s: 's9' },
      { t: '  }', s: null },
      { t: '  delay(100);', s: 's10' },
      { t: '}', s: null }
    ],
    steps: [
      { id: 's1', text: '光敏电阻的一头接 5V。', circuit: ['c_ldr', 'c_5v', 'e_5v'] },
      { id: 's2', text: '另一头接 A0，同时和 10k 的上端接在一起。这个点就是分压点。', circuit: ['c_ldr', 'c_A0', 'c_r10k', 'e_a0'] },
      { id: 's3', text: '10k 的下端接 GND，分压电路就完整了。', circuit: ['c_r10k', 'c_gnd', 'e_gnd'] },
      { id: 's4', text: 'LED 与 220Ω 串在 D9 和 GND 之间。', circuit: ['c_led', 'c_r220', 'c_D9', 'c_gnd', 'e_led_1', 'e_led_2', 'e_led_3'] },
      { id: 's5', text: 'setup 里把 D9 设为输出。', circuit: ['c_D9'] },
      { id: 's6', text: 'loop 里读 A0：天越黑，这个数越小。', circuit: ['c_A0'] },
      { id: 's7', text: '和阈值 {{th}} 比一下：比 {{th}} 小，就当是黑了。', circuit: ['c_A0'] },
      { id: 's8', text: '黑了就把 D9 拉高，灯亮。', circuit: ['c_D9', 'c_led'] },
      { id: 's9', text: '不黑就拉低，灯灭。', circuit: ['c_D9'] },
      { id: 's10', text: '每 100 毫秒看一次，够用，也不吵。', circuit: ['c_A0'] }
    ]
  }
};
