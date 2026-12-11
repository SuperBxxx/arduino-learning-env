# 图片来源与许可

| 文件 | 来源 | 许可 | 说明 |
|---|---|---|---|
| `uno.jpg` | [img.xiaodingchui.com](https://img.xiaodingchui.com/2020/08/arduino-UNO.bcc69bde%E5%89%AF%E6%9C%AC-1024x615.jpg)（Bing 图片搜索） | **未确认** | 实拍图，演示用；公开前请换成自己拍的 |
| `led_red.jpg` | Fritzing 元件库 `LED-5mm-red-leg.svg` | CC BY-SA 3.0 | 已渲染并裁切到 900×675 |
| `r220.jpg` | Fritzing `resistor_220.svg` | CC BY-SA 3.0 | 色环：红红棕金 |
| `r10k.jpg` | 由 `resistor_220.svg` **改色**得到 | CC BY-SA 3.0（衍生） | 色环改为棕黑橙金，对应 10kΩ |
| `button.jpg` | Fritzing `basic_pbutton.svg` | CC BY-SA 3.0 | 四脚轻触按键 |
| `ldr.jpg` | Fritzing `ldr.svg` | CC BY-SA 3.0 | 光敏电阻 |

## Fritzing 元件库

<https://github.com/fritzing/fritzing-parts> · CC BY-SA 3.0

比我上一轮用线稿画的占位图准确得多：引脚、色环、封装都是标准画法，而且和学生在 Fritzing 里看到的一致。

- 原始 SVG 留在 `assets/parts/src/`，不要删。
- 重新渲染：`tools/fritzing.html`，用 Chrome 截 900×675 的图再裁。
- `r10k.svg` 是从 `r220.svg` 改的：把前两条色环换成棕、黑，乘数环换成橙。因为库里只有 220Ω 这一支电阻。

## 注意

`uno.jpg` 是网上找的实拍图，**版权未确认**。教学原型内部演示没问题；如果要进报告配图或公开，建议自拍一张替换，或者改用 `assets/parts/src/uno.svg`（Fritzing 的板子图，CC BY-SA，样式和其他 5 件统一）。
