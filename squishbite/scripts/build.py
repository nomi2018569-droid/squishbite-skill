"""Build the complete offline SquishBite toy, using Python's standard library."""
import argparse
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
A = ROOT / 'assets'
IDS = {'01':'clay', '02':'crystal', '03':'yarn', '05':'pixel', '06':'pop'}
MODULES = ('recipes sim bag pressure materials layers render assets '
           'audio play web collection main').split()


def text(path):
    return path.read_text(encoding='utf-8')


def js(value):
    return json.dumps(value,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')


def encode(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


def image(path, transparent=True):
    b=path.read_bytes()
    if b.startswith(b'\x89PNG\r\n\x1a\n') and len(b)>32:
        kind='png'
        alpha=b[25] in (4,6) or b'tRNS' in b
    elif b[:4]==b'RIFF' and b[8:12]==b'WEBP' and len(b)>25:
        kind='webp'
        alpha=(b[12:16]==b'VP8X' and b[20]&16) or (b[12:16]==b'VP8L' and b[24]&16)
    elif b[:2]==b'\xff\xd8' and not transparent:
        kind='jpeg'
        alpha=False
    else:
        raise ValueError('请使用 PNG 或 WebP')
    if transparent and not alpha:
        raise ValueError('请提供带透明通道的 PNG 或 WebP')
    return 'data:image/'+kind+';base64,'+base64.b64encode(b).decode('ascii')


def build():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--style',choices=['all',*IDS],default='all')
    p.add_argument('--image',action='append',default=[],metavar='ID=PATH')
    p.add_argument('--out',required=True,type=Path)
    p.add_argument('--color')
    p.add_argument('--name')
    args=p.parse_args()
    if args.out.suffix.lower()!='.html' or args.out.resolve().is_relative_to(ROOT):
        p.error('请输出到安装目录外的 .html 文件')
    if args.color is not None and not re.fullmatch('#[0-9a-fA-F]{6}',args.color):
        p.error('颜色请用 #RRGGBB')
    custom={}
    for item in args.image:
        k,sep,path=item.partition('=')
        if not sep or not path or k not in IDS or k in custom:
            p.error('请给出不重复的 编号=路径')
        if args.style not in ('all',k):
            p.error('图片与所选编号不符')
        custom[k]=Path(path)
    if args.name and not custom:
        p.error('自定义物品需要 --image')
    keys=list(custom) or (list(IDS) if args.style=='all' else [args.style])
    names={IDS[k]:k for k in keys}
    rows=[r for r in json.loads(text(A/'recipes.json')) if r['id'] in names]
    if set(r['id'] for r in rows)!=set(names):
        p.error('缺少画风配方')
    for r in rows:
        if args.color:
            r['color']=args.color
    pics={k:image(A/(k+'.jpg'),False) for k in ('desk','bag','neutral')}
    for key,k in sorted(names.items()):
        pics[key+'_skin']=image(custom.get(k,A/(k+'.webp')))
    sounds={f.stem:encode(f) for f in sorted(A.glob('*.mp3'))}
    data='window.ITEMS={};window.STOCK={};window.RECIPE=null;\n'
    data+='window.RECIPE='+js(rows)+';\nwindow.PICTURES='+js(pics)+';\n'
    data+='window.SAMPLE_BYTES='+js(sounds)+';\n'
    data+="window.inlineClip=function(n){return 'data:audio/mpeg;base64,'+SAMPLE_BYTES[n]};\n"
    data+='window.SB='+js(dict(ids=names,custom=bool(custom),
                               name=args.name or ('我的捏捏' if custom else '草莓蛋糕')))+';'
    scripts=[data]+[text(A/'engine'/(key+'.js')) for key in MODULES]
    tags='\n'.join('<script>'+s.replace('</script',r'<\/script')+'</script>' for s in scripts)
    css=text(A/'style.css')
    for name,file in [('pixel','night'),('yarn','felt')]:
        css=css.replace('%%'+name+'%%',image(A/(file+'.webp'),False) if name in names else '')
    notices=text(ROOT/'LICENSE')+'\n'+text(ROOT/'NOTICE')
    page=text(A/'template.html').replace('<!--CREDITS-->','<!--\n'+notices+'\n-->')
    page=page.replace('<!--STYLE-->','<style>'+css+'</style>').replace('<!--SCRIPTS-->',tags)
    first=rows[0]
    page=page.replace('data-skin="pop"', 'data-skin="'+first['id']+'"',1)
    page=page.replace('id="number">06','id="number">'+names[first['id']],1)
    page=page.replace('>美式波普<','>'+first['name'].replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')+'<')
    args.out.parent.mkdir(exist_ok=True,parents=True)
    args.out.write_bytes(page.encode('utf-8'))
    print(args.out,', '.join(r['id'] for r in rows),len(page.encode('utf-8')),'bytes')


if __name__=='__main__':
    try:
        build()
    except (ValueError,OSError,KeyError) as e:
        raise SystemExit(str(e))
