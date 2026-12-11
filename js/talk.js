/* 闲聊与咨询：不生成方案，只回答问题并把话头递回三个模板。
 * 每条规则按当前语言给中文或英文版本。
 */
(function () {
  const PLANS = [
    ['blink_led', '让灯闪'],
    ['button_led', '按一下才亮'],
    ['ldr_led', '天黑自动亮']
  ];

  const chips = () =>
    `<div class="chips">${PLANS.map(
      ([id, label]) => `<button class="chip" data-plan-pick="${id}">${window.t(label)}</button>`
    ).join('')}</div>`;

  const NEED = [
    [/防盗|报警|人体|红外|移动检测|alarm|security|motion|pir/i, {
      zh: '人体红外（PIR）传感器 + 蜂鸣器',
      en: 'a PIR motion sensor plus a buzzer'
    }],
    [/温度|湿度|测温|temperature|humidity/i, { zh: 'DHT11 之类的温湿度模块 + 一根数据线', en: 'a DHT11-style temperature/humidity module' }],
    [/电机|舵机|转动|马达|motor|servo/i, { zh: '舵机或电机 + 驱动板 + 独立电源', en: 'a servo or motor, a driver board, and its own power supply' }],
    [/屏幕|lcd|oled|显示|display|screen/i, { zh: 'I2C 屏 + 两根信号线', en: 'an I2C display and two signal wires' }],
    [/wifi|无线|联网|蓝牙|手机|wireless|bluetooth/i, { zh: 'ESP8266 / ESP32 这类带无线的主控', en: 'an ESP8266 or ESP32 class board with wireless built in' }],
    [/蜂鸣|响|声音|叫|buzzer|sound|beep/i, { zh: '蜂鸣器（有源的最省事）', en: 'a buzzer (an active one is simplest)' }]
  ];

  const RULES = [
    {
      test: /^(你好|hi|hello|在吗|嗨|哈喽|hey|yo)/i,
      zh: () => `<p>在。你想让板子做点什么？一句话就行，比如「让一颗灯闪起来」。</p>${chips()}`,
      en: () => `<p>Here. What should the board do? One sentence is enough — e.g. “blink an LED”.</p>${chips()}`
    },
    {
      test: /不知道|随便|推荐|有什么(能|可以|好)做|做点什么|没想好|入门|no idea|not sure|recommend|suggest|what should i|beginner/i,
      zh: () =>
        `<p>三个方向，难度从低到高：</p>
         <p class="talk-list">
          ① <b>让灯闪</b> —— 只学输出，7 步 3 件<br>
          ② <b>按一下才亮</b> —— 学输入，10 步 5 件<br>
          ③ <b>天黑自动亮</b> —— 学模拟量，10 步 5 件
         </p>
         <p>先做 ①。灯亮起来那一刻，后面都好说。</p>${chips()}`,
      en: () =>
        `<p>Three directions, easiest first:</p>
         <p class="talk-list">
          ① <b>Blink an LED</b> — output only, 7 steps, 3 parts<br>
          ② <b>Light on press</b> — input, 10 steps, 5 parts<br>
          ③ <b>Lights when dark</b> — analog input, 10 steps, 5 parts
         </p>
         <p>Start with ①. Once the LED lights up, the rest follows.</p>${chips()}`
    },
    {
      test: /难(吗|不难)|多久|几分钟|简单|复杂|零基础|好不好学|how (hard|long)|difficult|easy|too hard/i,
      zh: () => {
        const p = window.PROJECTS;
        return `<p>按现在的数据量算：</p>
        <p class="talk-list">
          <b>让灯闪</b>：${p.blink_led.steps.length} 步，${p.blink_led.parts.length} 件物件，接线只有 3 根<br>
          <b>按一下才亮</b>：${p.button_led.steps.length} 步，${p.button_led.parts.length} 件，多一个下拉电阻<br>
          <b>天黑自动亮</b>：${p.ldr_led.steps.length} 步，${p.ldr_led.parts.length} 件，多一个分压
        </p>
        <p>第一次做，20 分钟内能点亮的只有第一个。</p>${chips()}`;
      },
      en: () => {
        const p = window.PROJECTS;
        return `<p>By the numbers:</p>
        <p class="talk-list">
          <b>Blink an LED</b>: ${p.blink_led.steps.length} steps, ${p.blink_led.parts.length} parts, 3 wires<br>
          <b>Light on press</b>: ${p.button_led.steps.length} steps, ${p.button_led.parts.length} parts, one extra pull-down<br>
          <b>Lights when dark</b>: ${p.ldr_led.steps.length} steps, ${p.ldr_led.parts.length} parts, one extra divider
        </p>
        <p>First time round, only the first one lights up within 20 minutes.</p>${chips()}`;
      }
    },
    {
      test: /为什么|原理|电阻|烧|电流|电压|分压|上拉|下拉|why|resistor|current|voltage|burn/i,
      zh: () =>
        `<p>拿最常问的一个说：<b>电阻为什么不能省。</b></p>
         <p>LED 直接接 5V，电流会冲到烧毁。串一个 220Ω，电流被压到 20mA 左右，正好是它的额定值。</p>
         <p>另一个容易踩的：按钮要配 10k 下拉电阻，不然松开时引脚悬空，读数是随机的。</p>${chips()}`,
      en: () =>
        `<p>The one people ask most: <b>why the resistor can't be skipped.</b></p>
         <p>An LED straight onto 5V pulls far too much current and burns out. A 220Ω in series holds it near 20mA, which is what it's rated for.</p>
         <p>The other classic: the button needs a 10k pull-down, or the pin floats when released and the reading is random.</p>${chips()}`
    },
    {
      test: /买|多少钱|哪里|清单|准备什么|配件|buy|cost|price|shopping|what do i need|parts list/i,
      zh: () =>
        `<p>三个项目加起来就 6 件，入门套装里基本都有：</p>
         <p class="talk-list">
          Arduino Uno R3 · 红色 LED · 220Ω · 10kΩ · 轻触按钮 · 光敏电阻
         </p>
         <p>不用买屏、不用买扩展板。</p>${chips()}`,
      en: () =>
        `<p>All three projects together need six parts, and most starter kits have them:</p>
         <p class="talk-list">
          Arduino Uno R3 · red LED · 220Ω · 10kΩ · tactile button · photoresistor
         </p>
         <p>No display, no shields.</p>${chips()}`
    },
    {
      test: /不对|不是|错了|算了|重来|没懂|没听懂|wrong|never mind|start over|didn'?t get/i,
      zh: () =>
        `<p>那我们重来。你想让板子做哪一类事？</p>
         <p class="talk-list">让它自己亮 / 对按键有反应 / 看环境自己动</p>${chips()}`,
      en: () =>
        `<p>Let's start over. Which kind of thing should it do?</p>
         <p class="talk-list">light itself / react to a button / react to the environment</p>${chips()}`
    },
    {
      test: /防盗|报警|温度|湿度|电机|舵机|屏幕|lcd|oled|wifi|无线|蓝牙|红外|超声波|人体|蜂鸣|alarm|security|temperature|humidity|motor|servo|display|screen|wireless|bluetooth|infrared|ultrasonic|buzzer/i,
      zh: (text) => {
        const hit = NEED.find(([re]) => re.test(text));
        const kit = hit ? hit[1].zh : '一个传感器 + 一个执行器';
        return `<p>这个现在的三个模板还做不了。</p>
        <p>它一般需要 <b>${kit}</b>。</p>
        <p>不过骨架是相通的：三个模板里最接近的是「按一下才亮」——都是"输入变一下，输出跟着变"。
        把按钮换成你要的传感器，逻辑几乎不用改。</p>${chips()}`;
      },
      en: (text) => {
        const hit = NEED.find(([re]) => re.test(text));
        const kit = hit ? hit[1].en : 'a sensor plus something to drive';
        return `<p>That's beyond the three projects for now.</p>
        <p>It usually needs <b>${kit}</b>.</p>
        <p>The skeleton is the same though: of the three, “Light on press” is closest — an input changes, the output follows.
        Swap the button for your sensor and the logic barely changes.</p>${chips()}`;
      }
    }
  ];

  window.Talk = {
    reply(text) {
      const t = String(text || '').trim();
      if (!t) return null;
      const rule = RULES.find((r) => r.test.test(t));
      if (!rule) return null;
      return (window.I18N && window.I18N.isEn ? rule.en : rule.zh)(t);
    }
  };
})();
