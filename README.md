# SquishBite · 五种画风的捏捏乐

**Ember** 制作的互动捏捏生成工具。选一款草莓蛋糕，或换上自己画的角色，生成一个带音效的离线网页。用手指或鼠标按压、拖动，再点「重捏」来一遍。

| 01 黏土 | 02 水晶 | 03 毛毡 | 05 像素 | 06 波普 |
| :---: | :---: | :---: | :---: | :---: |
| ![黏土](squishbite/assets/01.webp) | ![水晶](squishbite/assets/02.webp) | ![毛毡](squishbite/assets/03.webp) | ![像素](squishbite/assets/05.webp) | ![波普](squishbite/assets/06.webp) |
| 软软回弹 | 敲碎糖壳 | 慢慢鼓起 | 弹出爱心 | 果酱飞溅 |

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

## 二创和署名

欢迎修改代码、替换素材、录制视频和分享二创。代码使用 [MIT 许可](LICENSE)，允许商用。分发本软件的副本或实质性部分时，请保留相应版权与许可声明。模板已把这些声明写入生成的 HTML 中。

- SquishBite 公开版 © 2026 Ember。示例插图和两个场景背景由 AI 生成。
- 随附音效来自 [小黑AGI 的脆皮捏捏乐](https://github.com/xiaoheibro/cuipi-nienie-skill)，详见 [NOTICE](squishbite/NOTICE)。
- 分享演示视频时，欢迎标注「SquishBite by Ember」并附上本项目链接。

[查看制作说明](squishbite/SKILL.md)
