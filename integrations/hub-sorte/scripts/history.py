import html
import glob,zipfile,re,xml.etree.ElementTree as ET
def rows(f):
 z=zipfile.ZipFile(f)
 text=[''.join(e.itertext()) for e in ET.fromstring(z.read('xl/sharedStrings.xml'))] if 'xl/sharedStrings.xml' in z.namelist() else []
 for _,e in ET.iterparse(z.open('xl/worksheets/sheet1.xml')):
  if e.tag.endswith('}row'):
   row=[None]*160
   for index,c in enumerate(e):
    a=re.sub('[0-9]+','',c.get('r',''));i=0 if a else index+1
    for x in a:i=i*26+ord(x)-64
    v=''.join(c.itertext())
    row[i-1]=text[int(v)] if v and c.get('t')=='s' else v
   yield row
   e.clear()
from datetime import datetime,timezone
import os,sys,subprocess,json,gzip,hashlib,urllib.parse,tempfile
from pathlib import Path
from decimal import Decimal
base='https://servicebus3.caixa.gov.br/portaldeloterias/api/'
# Arquivo, dezenas, universo, índices de rateio, arrecadação
games={
'mega-sena':('Mega-Sena',6,60,[10,12,14],16),
'lotofacil':('Lotofácil',15,25,[19,21,23,25,27],29),
'quina':('Quina',5,80,[9,11,13,15],17),
'lotomania':('Lotomania',20,100,list(range(24,37,2)),38),
'dupla-sena':('Dupla Sena',6,50,[10,12,14,16,24,26,28,30],32),
'timemania':('Timemania',7,80,list(range(12,23,2)),24),
'dia-de-sorte':('Dia de Sorte',7,31,list(range(12,21,2)),22),
'super-sete':('Super 7',7,10,list(range(11,20,2)),21),
'mais-milionaria':('+Milionária',6,50,list(range(12,31,2)),32),
'federal':('Federal',5,999999,[3,5,7,9,11],0)}
def cents(s):
 if s is None or s.strip() in ('','-','R$-'):return None
 if s.strip() in ('Sim','Não'):return None
 return int(Decimal(s.replace('R$','').replace('.','').replace(',','.').strip())*100)
def fetch(name,endpoint):
 p=root/name
 if not p.exists():subprocess.run(['curl','--retry','2','--max-time','45','-fsSL',base+endpoint,'-o',str(p)],check=True)
 return p
def build(k,spec):
 name,count,pool,cols,rev=spec
 slug=k.replace('-','')
 file=fetch(name+'.xlsx','resultados/download?modalidade='+urllib.parse.quote(name))
 latest=json.loads(fetch(slug+'.json',slug).read_bytes())
 rr=rows(file);h=next(rr);records=[]
 for row in rr:
  if not row[0]:continue
  n=int(row[0]);date=datetime.strptime(row[1],'%d/%m/%Y').date().isoformat()
  numbers=list(map(int,row[2:2+count] if k!='federal' else row[2:12:2]))
  if not k in ('federal','super-sete'):numbers.sort()
  extra=None
  if k=='dupla-sena':extra=sorted(map(int,row[17:23]))
  if k=='mais-milionaria':extra=sorted(map(int,row[8:10]))
  if k=='dia-de-sorte':extra=int(row[9]) if row[9].isdigit() else 1+'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split().index(html.unescape(row[9]).lower().strip())
  if k=='timemania':extra=html.unescape(row[9]).strip()
  if k=='super-sete':assert all(0<=x<=9 for x in numbers)
  elif k!='federal':
   low=0 if k=='lotomania' else 1
   assert len(set(numbers))==count and min(numbers)>=low and max(numbers)<pool+low,(k,n,numbers)
  if k in ('dupla-sena','mais-milionaria'):assert min(extra)>0 and max(extra)<=(6 if k=='mais-milionaria' else 50) and len(set(extra))==len(extra)
  if k=='dia-de-sorte':assert 1<=extra<=12
  tiers=[]
  for i,c in enumerate(cols):
   w=row[c-(2 if not i else 1)]
   tiers.append([None if k=='federal' or w in (None,'','-') else int(w),cents(row[c])])
  records.append([n,date,numbers,extra,tiers,cents(row[rev]) if rev else None,cents(row[rev+1]) if rev else None,cents(row[rev-1]) if rev else None,row[cols[0]-1] if rev else None])
 assert len(set(x[0] for x in records))==len(records)
 records.sort(reverse=True)
 assert records[0][0]<=latest['numero']<=records[0][0]+1,(k,records[0][0],latest['numero'])
 if records[0][0]==latest['numero']:assert records[0][2]==list(map(int,latest['listaDezenas']))
 data={'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'latest':latest,'rows':records}
 dest=Path('data/'+k+'.gz')
 if dest.exists():
  old=json.loads(gzip.decompress(dest.read_bytes()))
  assert latest['numero']>=old['latest']['numero'] and {x[0] for x in old['rows']}<={x[0] for x in records}
  if old['sha256']==data['sha256'] and old['latest']==latest:return
 data['updatedAt']=datetime.now(timezone.utc).isoformat()
 dest.write_bytes(gzip.compress(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode(),mtime=0))
 print(k,len(records),latest['numero'])
with tempfile.TemporaryDirectory() as tmp:
 root=Path(sys.argv[1] if len(sys.argv)>1 else tmp)
 errors=[]
 for k,v in games.items():
  try:build(k,v)
  except Exception as e:errors.append(k);print('ERROR',k,locals().get('n'),str(e)[:145]);import traceback;traceback.print_exc(limit=2)
 if errors:raise SystemExit(1)
