/* 中英切换：以中文原文为 key 查表。没收录的字符串原样返回。 */
(function () {
  const EN = {
  "ATmega328P · 16MHz · 14 个数字引脚 · 6 个模拟输入": "ATmega328P · 16MHz · 14 digital pins · 6 analog inputs",
  "最常用的入门主控板": "The most common starter board",
  "USB 供电时不要同时接外部 9V": "Don't power it from USB and a 9V battery at once",
  "红色 LED": "Red LED",
  "5mm · 正向压降约 2V · 额定 20mA": "5mm · ~2V forward drop · 20mA rated",
  "长脚是正极（阳极），短脚是负极": "Long leg is the anode (+), short leg the cathode (−)",
  "必须串电阻，直接接 5V 会烧掉": "Always use a resistor — 5V direct will burn it out",
  "电阻 220Ω": "Resistor 220Ω",
  "1/4W 碳膜 · 色环：红红棕金": "1/4W carbon film · bands: red-red-brown-gold",
  "限制电流，保护 LED": "Limits the current",
  "阻值过大会让灯很暗": "Too large a value and the LED gets dim",
  "电阻 10kΩ": "Resistor 10kΩ",
  "1/4W 碳膜 · 色环：棕黑橙金": "1/4W carbon film · bands: brown-black-orange-gold",
  "把悬空的引脚拉到确定的电平": "Pulls a floating pin to a known level",
  "漏了它，按钮没按下时读数是随机的": "Skip it and the reading is random when nothing is pressed",
  "轻触按钮": "Tactile button",
  "四脚 · 常开（按下才通）": "4 pins · normally open",
  "同侧两只脚是通的，跨中缝插最稳": "Pins on the same side are already connected",
  "两只脚插在同一侧等于没接": "Both pins on one side means it is not wired at all",
  "光敏电阻": "Photoresistor",
  "亮阻约 10kΩ · 暗阻可达 1MΩ": "~10kΩ lit · up to 1MΩ dark",
  "光越强，电阻越小": "Brighter light, lower resistance",
  "要和一个固定电阻分压，才有可读的电压": "Needs a fixed resistor to form a divider, or there is no voltage to read",
  "跳线": "jumper",
  "节点": "node",
  "让一颗 LED 闪烁": "Blink an LED",
  "用 D9 每隔 500 毫秒给 LED 通电一次，灯就闪起来。": "D9 powers the LED for 500ms at a time, so it blinks.",
  "灯会一直闪，除非断电。": "It keeps blinking until you unplug it.",
  "把 LED 插到面包板上，长脚和短脚各占一列。": "Push the LED into the breadboard, one column per leg.",
  "一根跳线，从 LED 长脚那一列连到板子上的 D9 孔。": "One jumper from the LED's long leg to the D9 header.",
  "220Ω 的一头，插在 LED 短脚那一列。": "One end of the 220Ω into the LED's short leg column.",
  "220Ω 的另一头接 GND 孔，回路闭合。": "The other end to GND — the loop is closed.",
  "在 setup 里把 D9 设为输出，告诉板子这个脚要往外送电压。": "In setup, set D9 as an output so the pin can drive voltage out.",
  "loop 里给 D9 高电平，电流走完整个回路，灯亮；等 {{ms}} 毫秒。": "In loop, drive D9 HIGH — current runs the whole loop and the LED lights; wait {{ms}}ms.",
  "再给低电平，灯灭；再等 {{ms}} 毫秒，然后从头开始。": "Then LOW — it goes dark; wait {{ms}}ms and start over.",
  "读你的代码，按代码改变 D9 的电压": "Reads your code and drives the D9 pin",
  "把电流变成光": "Turns current into light",
  "把电流压到 LED 能承受的范围": "Keeps the current within what the LED can take",
  "闪烁间隔": "Blink interval",
  "按一下按钮，灯才亮": "Light an LED while the button is held",
  "D2 负责读按钮，D9 负责点灯：读到的值原样写给 D9，按下就亮。": "D2 reads the button, D9 drives the LED: whatever D2 reads goes straight to D9.",
  "按住才亮，松开就灭，不会锁存。": "Lit while held, dark when released — no latching.",
  "把按钮跨在面包板中缝上，四只脚分在两边。": "Straddle the button over the breadboard's centre gap.",
  "按钮左边那一列接一根线到 5V 孔。": "One jumper from the button's left column to 5V.",
  "同一个左边那一列，再引一根线往下，接到 10k 电阻的上端。": "From that same column, a jumper down to the top of the 10k.",
  "10k 的下端接 GND：没按下时，D2 被稳稳拉低。": "The bottom of the 10k to GND, so D2 is held low when nothing is pressed.",
  "还是这个节点，引一根线到 D2。这个脚负责\"读\"。": "From that node, a jumper to D2 — this is the pin that reads.",
  "LED 和 220Ω 串起来：D9 → 220Ω → LED → GND。": "LED and 220Ω in series: D9 → 220Ω → LED → GND.",
  "setup：D2 设成输入，D9 设成输出。": "setup: D2 as input, D9 as output.",
  "loop 里先读 D2：按下是 HIGH，松开是 LOW。": "In loop, read D2: HIGH while pressed, LOW when released.",
  "把读到的值原样写给 D9：按下就亮，松开就灭。": "Write that value straight to D9: lit while pressed, dark when released.",
  "每 10 毫秒读一次，够快，也不会读数抖动。": "Read every 10ms — fast enough, and stable.",
  "一边读 D2 的电平，一边驱动 D9": "Reads D2 while driving D9",
  "把\"手指按下\"变成一次电平变化": "Turns finger-down into a level change",
  "没按下时把 D2 稳稳拉低，读数才不飘": "Holds D2 low when idle, so the reading stays stable",
  "告诉你按钮被按下了": "Tells you the button was pressed",
  "天黑了自动开灯": "Lights when dark",
  "光敏电阻和 10k 分压，A0 读出电压；低于阈值就当是黑了，点亮 D9。": "A photoresistor and a 10k form a divider; A0 reads the voltage and lights D9 below the threshold.",
  "阈值是写死的，换环境要重新调。": "The threshold is hard-coded — you'll need to retune it in a new room.",
  "光敏电阻的一头接 5V。": "One leg of the photoresistor to 5V.",
  "另一头接 A0，同时和 10k 的上端接在一起。这个点就是分压点。": "The other leg to A0 and to the top of the 10k — that's the divider node.",
  "10k 的下端接 GND，分压电路就完整了。": "The bottom of the 10k to GND — the divider is complete.",
  "LED 与 220Ω 串在 D9 和 GND 之间。": "LED and 220Ω in series between D9 and GND.",
  "setup 里把 D9 设为输出。": "In setup, set D9 as an output.",
  "loop 里读 A0：天越黑，这个数越小。": "In loop, read A0 — the darker it gets, the lower the number.",
  "和阈值 {{th}} 比一下：比 {{th}} 小，就当是黑了。": "Compare against {{th}}: below {{th}} counts as dark.",
  "黑了就把 D9 拉高，灯亮。": "Dark → drive D9 HIGH, the LED lights.",
  "不黑就拉低，灯灭。": "Otherwise LOW, and it goes dark.",
  "每 100 毫秒看一次，够用，也不吵。": "Check every 100ms — responsive enough.",
  "读 A0 的电压，再驱动 D9": "Reads A0 and drives D9",
  "把\"天多黑\"变成\"电阻多大\"": "Turns how-dark into how-many-ohms",
  "和光敏电阻分压，把电阻变化变成电压变化": "Shares a divider with the photoresistor, turning resistance into voltage",
  "天黑了替你开灯": "Lights your way when it gets dark",
  "阈值": "Threshold",
  "会话": "Chats",
  "新对话": "New chat",
  "还没有对话": "No chats yet",
  "说需求": "Ask",
  "方案与物件": "Plan",
  "三栏联动": "Build",
  "换一个": "Start over",
  "发送": "Send",
  "比如：让一颗灯闪起来": "e.g. blink an LED",
  "让一颗灯闪起来": "Blink an LED",
  "按一下按钮灯才亮": "Light on press",
  "让灯闪": "Blink",
  "按一下才亮": "On press",
  "天黑自动亮": "When dark",
  "闪": "Blink",
  "按下才亮": "On press",
  "无": "none",
  "按钮": "Button",
  "方案": "Plan",
  "动作": "Action",
  "输入": "Input",
  "输出": "Output",
  "注意": "Note",
  "就用这个，看物件": "Use this, show parts",
  "你说的是": "You said",
  "这句我没接住。先选一个方向：": "I couldn't parse that. Pick a direction:",
  "这个我听不太准，选一个：": "Not sure what you meant — pick one:",
  "好，那就这个：": "OK, going with:",
  "物件": "Parts",
  "默认全选": "all selected",
  "一句话": "In short",
  "在这次搭建里": "In this build",
  "把鼠标停在物件上": "Hover a part",
  "物件齐了": "Ready",
  "还差": "Missing",
  "步骤": "Steps",
  "代码": "Code",
  "电路": "Circuit",
  "复制": "Copy",
  "已复制": "Copied",
  "电源": "Power",
  "信号": "Signal",
  "↑↓ 走 · Esc 取消": "↑↓ to move · Esc to clear",
  "悬停任意一栏，另外两栏跟着亮": "Hover any column — the other two follow",
  "点任意一根线，看它连的是哪一步": "Click a wire to see which step it belongs to",
  "只接线": "wiring only",
  "连接模型": "Connect a model",
  "接口地址": "Endpoint",
  "模型": "Model",
  "取消": "Cancel",
  "保存并连接": "Save and connect",
  "Key 只写进本机的 chat.config.json，不会存到浏览器里。": "The key is written to chat.config.json on this machine — never stored in the browser.",
  "回到首页": "Back to start",
  "叫出助手": "Open assistant",
  "设置": "Settings",
  "助手": "Assistant",
  "开始搭建": "Start building",
  "换个说法，或补一句": "Rephrase, or add a detail",
  "毫秒": "ms",
  "描述你想让它做什么": "Describe what you want it to do"
};

  const STORE = 'arduino.lang';

  window.I18N = {
    lang: 'zh',
    en: EN,
    t(s) {
      if (this.lang !== 'en' || s == null) return s;
      const hit = EN[String(s).trim()];
      return hit != null ? hit : s;
    },
    get isEn() {
      return this.lang === 'en';
    },
    init() {
      try {
        const saved = localStorage.getItem(STORE);
        if (saved === 'en' || saved === 'zh') this.lang = saved;
      } catch (e) {}
      return this.lang;
    },
    set(lang) {
      this.lang = lang;
      try {
        localStorage.setItem(STORE, lang);
      } catch (e) {}
    },
    localizeStatic() {
      document.querySelectorAll('[data-i18n]').forEach((el) => {
        if (!el.dataset.zhHtml) el.dataset.zhHtml = el.innerHTML;
        if (this.lang === 'en') {
          const en = this.en[el.dataset.i18n];
          if (en) el.textContent = en;
        } else {
          el.innerHTML = el.dataset.zhHtml;
        }
      });
    }
  };

  window.t = (s) => window.I18N.t(s);
})();
