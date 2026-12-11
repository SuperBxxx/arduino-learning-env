/* 演示蓝图：一个不在三个模板里的项目，用来验证「蓝图 → 图 + 码」这条链路。 */
window.DEMO_BP = {
  id: 'demo_heat',
  title: '过热就闪灯',
  pitch: 'NTC 和 10k 分压，A0 读温度；超过阈值就让 D9 闪。',
  note: '阈值是估的，实际环境要重新调。',
  slots: { action: '过热闪烁', input: '热敏电阻', output: 'LED' },
  parts: [
    { id: 'uno', role: '读 A0，驱动 D9' },
    { id: 'ntc', name: 'NTC 热敏电阻', spec: '10kΩ @25°C · B=3950', role: '温度越高，电阻越小' },
    { id: 'r10k', role: '和 NTC 组成分压' },
    { id: 'led_red', role: '过热时闪给你看' },
    { id: 'r220', role: '把电流压到安全范围' }
  ],
  nets: [
    { from: '5V', to: 'GND', via: [{ id: 'ntc' }, 'r10k'], tap: { after: 0, to: 'A0' } },
    { from: 'D9', to: 'GND', via: ['r220', 'led_red'] }
  ],
  code: [
    { t: 'int ledPin = 9;', s: null },
    { t: 'int sensorPin = A0;', s: null },
    { t: 'int threshold = 600;', s: null },
    { t: '', s: null },
    { t: 'void setup() {', s: null },
    { t: '  pinMode(ledPin, OUTPUT);', s: 's5' },
    { t: '}', s: null },
    { t: '', s: null },
    { t: 'void loop() {', s: null },
    { t: '  int t = analogRead(sensorPin);', s: 's6' },
    { t: '  if (t > threshold) {', s: 's7' },
    { t: '    digitalWrite(ledPin, HIGH);', s: 's8' },
    { t: '  } else {', s: null },
    { t: '    digitalWrite(ledPin, LOW);', s: 's9' },
    { t: '  }', s: null },
    { t: '}', s: null }
  ],
  steps: [
    { id: 's1', text: 'NTC 的一头接 5V。', parts: ['ntc'] },
    { id: 's2', text: '另一头接 A0，同时和 10k 的上端接在一起。', parts: ['ntc', 'r10k'], pins: ['A0'] },
    { id: 's3', text: '10k 的下端接 GND。', parts: ['r10k'] },
    { id: 's4', text: 'LED 和 220Ω 串在 D9 和 GND 之间。', parts: ['led_red', 'r220'], pins: ['D9'] },
    { id: 's5', text: 'setup 里把 D9 设为输出。', parts: [], pins: ['D9'] },
    { id: 's6', text: 'loop 里读 A0。', parts: [], pins: ['A0'] },
    { id: 's7', text: '和阈值比一下。', parts: [], pins: ['A0'] },
    { id: 's8', text: '超了就把 D9 拉高。', parts: [], pins: ['D9'] },
    { id: 's9', text: '没超就拉低。', parts: [], pins: ['D9'] }
  ]
};

window.DEMO_BP2 = {
  id: 'demo_buzz',
  title: '按一下响一声',
  pitch: '按钮接 D2，蜂鸣器由 D9 驱动；按下就响。',
  note: '按住会一直响，没有锁存。',
  slots: { action: '按下发声', input: '按钮', output: '蜂鸣器' },
  parts: [
    { id: 'uno', role: '读 D2，驱动 D9' },
    { id: 'button', role: '把按下变成电平' },
    { id: 'r10k', role: '下拉，防悬空' },
    { id: 'buzzer', role: '把电压变成声音' }
  ],
  nets: [
    { from: '5V', to: 'GND', via: ['button', 'r10k'], tap: { after: 0, to: 'D2' } },
    { from: 'D9', to: 'GND', via: ['buzzer'] }
  ],
  code: [
    { t: 'void setup() {', s: null },
    { t: '  pinMode(2, INPUT);', s: 's4' },
    { t: '  pinMode(9, OUTPUT);', s: 's4' },
    { t: '}', s: null },
    { t: '', s: null },
    { t: 'void loop() {', s: null },
    { t: '  digitalWrite(9, digitalRead(2));', s: 's5' },
    { t: '}', s: null }
  ],
  steps: [
    { id: 's1', text: '按钮跨在面包板中缝上。', parts: ['button'] },
    { id: 's2', text: '按钮左列接 5V。', parts: ['button'], pins: ['5V'] },
    { id: 's3', text: '10k 下端接 GND。', parts: ['r10k'], pins: ['GND'] },
    { id: 's4', text: 'setup 里配置 D2 输入、D9 输出。', parts: [], pins: ['D2', 'D9'] },
    { id: 's5', text: 'loop 里把 D2 的值直接写给 D9。', parts: ['buzzer'], pins: ['D2', 'D9'] }
  ]
};

window.DEMO_BP3 = {
  id: 'demo_pot',
  title: '旋钮调亮度',
  pitch: '电位器分压，A0 读出旋钮位置；这个值直接当 D9 的 PWM 占空比。',
  note: '电位器两端接反，旋钮方向会反过来。',
  slots: { action: '旋钮调亮度', input: '电位器', output: 'LED' },
  parts: [
    { id: 'uno', role: '读 A0，往 D9 输出 PWM' },
    { id: 'pot', role: '把旋钮角度变成电压' },
    { id: 'r220', role: '把电流压到安全范围' },
    { id: 'led_red', role: '亮度跟着旋钮走' }
  ],
  nets: [
    { from: '5V', to: 'GND', via: ['pot'], tap: { after: 0, from: 1, to: 'A0' } },
    { from: 'D9', to: 'GND', via: ['r220', 'led_red'] }
  ],
  code: [
    { t: 'int ledPin = 9;', s: null },
    { t: 'int knob = A0;', s: null },
    { t: '', s: null },
    { t: 'void setup() {', s: null },
    { t: '  pinMode(ledPin, OUTPUT);', s: 's3' },
    { t: '}', s: null },
    { t: '', s: null },
    { t: 'void loop() {', s: null },
    { t: '  int v = analogRead(knob);', s: 's4' },
    { t: '  analogWrite(ledPin, v / 4);', s: 's5' },
    { t: '  delay(20);', s: null },
    { t: '}', s: null }
  ],
  steps: [
    { id: 's1', text: '电位器两端分别接 5V 和 GND。', parts: ['pot'], pins: ['5V', 'GND'] },
    { id: 's2', text: '中间的抽头接 A0。', parts: ['pot'], pins: ['A0'] },
    { id: 's3', text: 'setup 里把 D9 设为输出。', parts: [], pins: ['D9'] },
    { id: 's4', text: 'loop 里读 A0，得到 0–1023。', parts: [], pins: ['A0'] },
    { id: 's5', text: '除以 4 变成 0–255，写给 D9。', parts: ['led_red', 'r220'], pins: ['D9'] }
  ]
};

window.DEMO_BP4 = {
  id: 'demo_relay',
  title: '继电器开关灯',
  pitch: 'D9 驱动继电器线圈，触点串在灯的回路上；小电流控制大电流。',
  note: '线圈接 COIL1/COIL2，触点用 C1/C2 这一组；引脚名取自器件定义。',
  slots: { action: '继电器开关', input: '继电器', output: 'LED' },
  parts: [
    { id: 'uno', role: '用 D9 驱动线圈' },
    { id: 'relay', role: '线圈通电时，触点闭合' },
    { id: 'r220', role: '限流' },
    { id: 'led_red', role: '被触点控制的那盏灯' }
  ],
  nets: [
    { from: 'D9', to: 'GND', via: [{ id: 'relay', in: 'COIL1', out: 'COIL2' }] },
    { from: '5V', to: 'GND', via: [{ id: 'relay', in: 'C1', out: 'C2' }, 'r220', 'led_red'] }
  ],
  code: [
    { t: 'void setup() {', s: null },
    { t: '  pinMode(9, OUTPUT);', s: 's3' },
    { t: '}', s: null },
    { t: '', s: null },
    { t: 'void loop() {', s: null },
    { t: '  digitalWrite(9, HIGH);', s: 's4' },
    { t: '  delay(1000);', s: null },
    { t: '  digitalWrite(9, LOW);', s: 's5' },
    { t: '  delay(1000);', s: null },
    { t: '}', s: null }
  ],
  steps: [
    { id: 's1', text: '线圈 COIL1 接 D9，COIL2 接 GND。', parts: ['relay'], pins: ['D9', 'GND'] },
    { id: 's2', text: '触点 C1 接 5V，C2 串 220Ω 和 LED 回 GND。', parts: ['relay', 'r220', 'led_red'], pins: ['5V'] },
    { id: 's3', text: 'setup 里把 D9 设为输出。', parts: [], pins: ['D9'] },
    { id: 's4', text: '拉高 D9，线圈通电，触点闭合，灯亮。', parts: ['relay'], pins: ['D9'] },
    { id: 's5', text: '拉低 D9，线圈断电，灯灭。', parts: ['relay'], pins: ['D9'] }
  ]
};

window.DEMO_BP5 = {
  id: 'demo_relay_en',
  title: 'A relay switches a lamp',
  pitch: 'D9 drives the relay coil, while the contacts sit in the lamp circuit: a small current controls a larger one.',
  note: 'Coil on COIL1/COIL2, contacts on C1/C2. Pin names come from the part definition, not from guesswork.',
  slots: { action: 'Relay switching', input: 'Relay', output: 'LED' },
  parts: [
    { id: 'uno', role: 'Drives the coil from D9' },
    { id: 'relay', role: 'Contacts close when the coil is energised' },
    { id: 'r220', role: 'Limits the current' },
    { id: 'led_red', role: 'The lamp the contacts switch' }
  ],
  nets: [
    { from: 'D9', to: 'GND', via: [{ id: 'relay', in: 'COIL1', out: 'COIL2' }] },
    { from: '5V', to: 'GND', via: [{ id: 'relay', in: 'C1', out: 'C2' }, 'r220', 'led_red'] }
  ],
  code: [
    { t: 'void setup() {', s: null },
    { t: '  pinMode(9, OUTPUT);', s: 's3' },
    { t: '}', s: null },
    { t: '', s: null },
    { t: 'void loop() {', s: null },
    { t: '  digitalWrite(9, HIGH);', s: 's4' },
    { t: '  delay(1000);', s: null },
    { t: '  digitalWrite(9, LOW);', s: 's5' },
    { t: '  delay(1000);', s: null },
    { t: '}', s: null }
  ],
  steps: [
    { id: 's1', text: 'Wire the coil between D9 and GND.', parts: ['relay'], pins: ['D9', 'GND'] },
    { id: 's2', text: 'Put the contacts in series with 220Ω and the LED, back to GND.', parts: ['relay', 'r220', 'led_red'], pins: ['5V'] },
    { id: 's3', text: 'Set D9 as an output in setup.', parts: [], pins: ['D9'] },
    { id: 's4', text: 'Drive D9 high: the coil energises, the contacts close, the LED lights.', parts: ['relay'], pins: ['D9'] },
    { id: 's5', text: 'Drive it low: the coil releases and the LED goes dark.', parts: ['relay'], pins: ['D9'] }
  ]
};
