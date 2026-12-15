import json,re,collections,pathlib,pdfplumber,sys,logging
from PIL import Image,ImageOps,ImageDraw
logging.getLogger('pdfminer').setLevel(logging.ERROR)
root=pathlib.Path(sys.argv[1])
pattern=r'(?:SRC|M[123]|OEUVRE|EXTRAIT|PROBLEMATIQUE|BILAN|OUVERTURE)\d{4}'
for file in sorted(root.glob('*.pdf')):
    name=file.stem.split('-',1)[1]
    expected=json.loads((root/(name+'-expected.json')).read_text(encoding='utf-8'))
    tokens=collections.Counter(re.findall(pattern,''.join(v for k,v in expected.items() if k not in ('title','reference'))))
    with pdfplumber.open(file) as pdf:
        text='\n'.join(p.extract_text() or '' for p in pdf.pages)
        actual=collections.Counter(re.findall(pattern,text))
        assert actual==tokens, (file.name,'missing/duplicate',tokens-actual,actual-tokens)
        for i,p in enumerate(pdf.pages):
            assert abs(p.width-841.89)<2 and abs(p.height-595.28)<2
            for c in p.chars:
                assert c['x0']>=5 and c['x1']<=p.width-4 and c['top']>=3 and c['bottom']<=p.height-3,(file.name,i,c['text'],c['x0'],c['top'])
    print('PASS PDF content and page boundaries',file.name)
images=[]
for p in sorted(root.glob('multipages-*.png')):
    im=Image.open(p).convert('RGB');im.thumbnail((560,400));canvas=Image.new('RGB',(580,430),'#dddddd');canvas.paste(im,((580-im.width)//2,20));ImageDraw.Draw(canvas).text((12,412),p.name,fill='black');images.append(canvas)
if images:
    grid=Image.new('RGB',(1740,430*((len(images)+2)//3)),'white')
    for i,im in enumerate(images):grid.paste(im,((i%3)*580,(i//3)*430))
    grid.save(root/'multipages-contact.png')
