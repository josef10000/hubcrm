"""Build a reviewable integration kit without tenant data or credentials."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib, json, sys
root=Path(__file__).resolve().parents[1]
files=['deploy/fiscal/installation.json','docs/fiscal/INSTALACAO108.md','docs/fiscal/ESCOPO108.md','docs/fiscal/HOMOLOGACAO.md','scripts/fiscal_radar.py','src/shared/sourceChecks60.json','src/shared/sources60.ts',
       'deploy/data-service/fiscal78.sql','deploy/data-service/fiscal108.sql','deploy/data-service/fiscal108.mjs',
       'deploy/operations-gateway/fiscal78.mjs','deploy/operations-gateway/fiscal108.mjs','deploy/operations-gateway/fiscal108.test.mjs']
config=json.loads((root/files[0]).read_text())
if config['defaults']['transmission'] or config['defaults']['providerBindings'] or config['agent']['enabled']:
    raise SystemExit('Use configuração sem provedores e sem transmissão.')
if len(sys.argv)!=2 or not sys.argv[1].endswith('.zip'):
    raise SystemExit('Informe um novo arquivo .zip de destino.')
with ZipFile(sys.argv[1],'x',compression=ZIP_DEFLATED) as out:
    checks=[]
    for filename in files:
        source=root/filename
        if source.is_symlink() or not source.resolve().is_relative_to(root):
            raise ValueError(filename)
        data=source.read_bytes()
        out.writestr(filename,data)
        checks.append(hashlib.sha256(data).hexdigest()+'  '+filename)
    out.writestr('SHA256SUMS','\n'.join(checks)+'\n')
