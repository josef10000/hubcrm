"""Compare official public resources with a reviewed local baseline. Never change tax rules."""
import datetime, hashlib, json, pathlib, sys, urllib.request, concurrent.futures
base = pathlib.Path(__file__).resolve().parents[1]
path = base / 'src/shared/sourceChecks60.json'
previous = json.loads(path.read_text()) if path.exists() else {}
sources = json.loads((base/'src/shared/sources60.ts').read_text().removeprefix('export default '))
def probe(name):
    old = previous.get(name, {})
    result = dict(old, checked=datetime.date.today().isoformat(), status='indisponível')
    try:
        with urllib.request.urlopen(sources[name], timeout=12) as response:
            data = response.read(12000001)
            if response.status != 200 or not 512 <= len(data) <= 12000000: return name,result
            digest = hashlib.sha256(data).hexdigest()
            result.update(hash=digest, status='revisar mudança' if old.get('hash',digest)!=digest or old.get('status')=='revisar mudança' else 'consultada')
    except (OSError,ValueError): pass
    return name,result
with concurrent.futures.ThreadPoolExecutor(5) as pool:
    result = dict(pool.map(probe,sources))
target = pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else path
target.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(sum(v['status']!='indisponível' for v in result.values()),'de',len(result))
