# SquishBite · 五款草莓蛋糕捏捏

**[下载五款完整试玩 HTML](https://github.com/nomi2018569-droid/squishbite-skill/raw/refs/heads/main/SquishBite-Full.html)** · [浏览完整引擎源码](squishbite/assets/engine) · [下载全部源码 ZIP](https://github.com/nomi2018569-droid/squishbite-skill/archive/refs/heads/main.zip)

把 HTML 保存到本地，用浏览器打开即可玩，不需要安装任何工具。若在 GitHub 文件页看到代码，点右上角下载原始文件。旧版用户请重新下载，已经安装的用户请更新整个 `squishbite` 文件夹后重新生成。

**[直接试玩 SquishBite 的 20 款甜品 ↗](https://squishbite.cc/?utm_source=github&utm_campaign=readme#berry)** · [捏爆珍珠奶茶](https://squishbite.cc/?utm_source=github&utm_campaign=readme_boba#boba) · [试试芒果布丁](https://squishbite.cc/?utm_source=github&utm_campaign=readme_mango#mango)

**Ember** 制作的互动捏捏生成工具。选一款草莓蛋糕，或换上自己画的角色，生成一个带音效的离线网页。用手指或鼠标按压、拖动，再点「重捏」来一遍。

| 01 黏土 | 02 水晶 | 03 毛毡 | 05 像素 | 06 波普 |
| :---: | :---: | :---: | :---: | :---: |
| ![黏土](squishbite/assets/01.webp) | ![水晶](squishbite/assets/02.webp) | ![毛毡](squishbite/assets/03.webp) | ![像素](squishbite/assets/05.webp) | ![波普](squishbite/assets/06.webp) |
| 推揉奶油 | 敲碎糖壳 | 慢慢鼓起 | 弹出爱心 | 碎壳爆珠 |

第一次打开默认进入「美式波普」。轻敲不同位置让糖壳裂开，按住并拖动推开果酱，再戳破露出的珠子。破壳后点「重捏」复原。波普、水晶、黏土和像素的脆皮都能轻点敲开，不用长按。毛绒针织是柔软款，可以反复按压，松手会慢慢弹回。

## 用 Codex 制作

复制这句话给能安装 Skill 的 Codex。

> 请安装 https://github.com/nomi2018569-droid/squishbite-skill/tree/main/squishbite 里的 squishbite Skill。

安装后试试下面两句。

> 用 $squishbite 做一份可以切换五种画风的草莓蛋糕捏捏，给我离线 HTML。

> 用 $squishbite 把我上传的透明图做成毛毡捏捏，按下去凹陷，松开后慢慢回弹。

也可以[下载整个项目](https://github.com/nomi2018569-droid/squishbite-skill/archive/refs/heads/main.zip)，解压后把含有 `SKILL.md` 的 `squishbite` 文件夹放入 `~/.agents/skills/`，或直接使用下方命令。

## 不安装也能生成

解压后在项目根目录打开终端。只需 Python 3.9 或更新版本，无需安装第三方库。Windows 可将 `python3` 换成 `py`。

```sh
python3 squishbite/scripts/build.py --style all --out SquishBite.html
```

用浏览器打开生成的 `SquishBite.html`。可用方向键切换，按 R 重置，声音可以关闭。

## 换成你的作品

准备一张你有权使用的透明 PNG 或 WebP，把它命名为 `mango.png`，放在项目根目录。下面的命令会套用水晶场景和碎裂效果，夹心改为芒果色。

```sh
python3 squishbite/scripts/build.py --style 02 --image "02=mango.png" --name "芒果布丁" --color "#ffac29" --out Mango.html
```

图片决定物品的外观。脚本负责场景、互动和音效。若希望同一个角色有多种造型，请分别准备相应的图片。支持生图的 AI 也可以根据你的描述先制作图片。默认的五款草莓蛋糕已经内置。

## 分享你的捏捏

打开生成的网页，点 **分享文案**，预览、编辑并复制。发帖时附上录屏，朋友想玩同一份作品时，另发 HTML 文件。分享链接带朋友去 [SquishBite 官网](https://squishbite.cc/?utm_source=github&utm_campaign=readme_share#boba) 体验更多甜品。

本地网页支持离线游玩，不上传图片，不回传操作。只有主动访问官网才需要联网。官方链接用固定参数区分入口和画风，不携带你的文件路径、图片或自定义名称。浏览器允许本地存储时，会在本机记住上次选中的款式和声音设置。

## 生成器和试玩版共用同一套代码

- [配方](squishbite/assets/recipes.json) 定义五款的层数、黏度、爆珠和触感。编号 01、02、03、05、06 分别对应 clay、crystal、yarn、pixel、pop。
- [物理模拟](squishbite/assets/engine/sim.js)、[分层破壳](squishbite/assets/engine/layers.js) 和 [渲染](squishbite/assets/engine/render.js) 均可修改。[主程序](squishbite/assets/engine/main.js) 包含手势处理、毛毡与像素绘制、Canvas 回退。
- [打包脚本](squishbite/scripts/build.py) 将代码、图像和音效内嵌到一个 HTML。本地重建五款后，运行 `python3 tests/check_build.py` 可检查仓库里的试玩文件是否和当前源码完全一致。
- 支持 WebGL 2 的设备使用硬件渲染，不支持时可回退到 Canvas 2D。光影和碎片细节会因设备而异。

## 二创和署名

欢迎修改代码、替换素材、录制视频和分享二创。代码使用 [MIT 许可](LICENSE)，允许商用。分发本软件的副本或实质性部分时，请保留相应版权与许可声明。模板已把这些声明写入生成的 HTML 中。

- SquishBite 公开版 © 2026 Ember。示例插图和两个场景背景由 AI 生成。
- 基础物理引擎、辅助纹理与音效来自 [小黑AGI 的脆皮捏捏乐](https://github.com/xiaoheibro/cuipi-nienie-skill)，详见 [NOTICE](squishbite/NOTICE)。
- 分享演示视频时，欢迎标注「SquishBite by Ember」并附上[官网试玩链接](https://squishbite.cc/?utm_source=remix&utm_campaign=credit#berry)。

[查看制作说明](squishbite/SKILL.md)
