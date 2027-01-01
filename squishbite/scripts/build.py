"""Build a self-contained SquishBite page from local artwork."""
import argparse
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
A = ROOT / 'assets'
STYLES = {'01':'奶油黏土','02':'梦幻水晶','03':'毛毡针织','05':'像素乐园','06':'美式波普'}


def data(file, check_alpha=True):
    b = file.read_bytes()
    if file.suffix.lower()=='.mp3':
        kind = 'audio/mpeg'
    elif b.startswith(b'\x89PNG\r\n\x1a\n') and len(b)>32:
        kind = 'image/png'
        if b[25] not in (4,6) and b'tRNS' not in b:
            raise ValueError('请提供带透明通道的 PNG')
    elif b[:4]==b'RIFF' and b[8:12]==b'WEBP':
        kind = 'image/webp'
        if check_alpha and not ((b[12:16]==b'VP8X' and b[20]&16) or (b[12:16]==b'VP8L' and b[24]&16)):
            raise ValueError('请提供透明 WebP')
    else:
        raise ValueError('图片需要 PNG 或 WebP')
    return 'data:'+kind+';base64,'+base64.b64encode(b).decode('ascii')


def build():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--style',choices=['all',*STYLES],default='all')
    p.add_argument('--image',action='append',default=[],metavar='ID=PATH')
    p.add_argument('--out',required=True,type=Path)
    p.add_argument('--color',default='#f44170')
    p.add_argument('--name')
    args=p.parse_args()
    if args.out.suffix.lower()!='.html':p.error('请输出 .html')
    if not re.fullmatch('#[0-9a-fA-F]{6}',args.color):p.error('颜色请用 #RRGGBB')
    custom={}
    for item in args.image:
        k,sep,path=item.partition('=')
        if not sep or not path or k not in STYLES or k in custom:p.error('请给出不重复的 编号=路径')
        custom[k]=Path(path)
    keys=list(STYLES) if args.style=='all' else [args.style]
    if custom and not set(custom).issubset(keys):p.error('图片与所选编号不符')
    if custom:keys=[k for k in keys if k in custom]
    if args.name and not custom:p.error('自定义物品需要 --image')
    rows=[]
    for k in keys:
        back={'03':'felt','05':'night'}.get(k)
        rows.append(dict(id=k,label=STYLES[k],pic=data(custom.get(k,A/(k+'.webp'))),
                         bg=data(A/(back+'.webp'),False) if back else None))
    sounds={x.stem:data(x) for x in sorted(A.glob('*.mp3'))}
    bundle=dict(custom=bool(custom),rows=rows,color=args.color,sounds=sounds,name=args.name or ('我的捏捏' if custom else '草莓蛋糕'))
    payload=json.dumps(bundle,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c').replace('>',r'\u003e')
    page=(A/'template.html').read_text(encoding='utf8')
    notices='\n'.join((ROOT/k).read_text(encoding='utf8') for k in ['LICENSE','NOTICE'])
    page=page.replace('<!--CREDITS-->','<!--\n'+notices+'\n-->').replace('/*DATA*/null',payload)
    args.out.parent.mkdir(exist_ok=True,parents=True)
    args.out.write_text(page,encoding='utf8')
    print(args.out,', '.join(keys),len(page.encode('utf8')),'bytes')


if __name__=='__main__':
    try:build()
    except (ValueError,OSError,IndexError) as e:raise SystemExit(str(e))
