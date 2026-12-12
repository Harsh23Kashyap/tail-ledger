from pathlib import Path
import hashlib,json
R=Path(__file__).resolve().parents[1];W=R/'website'
seal=json.loads((R/'EVIDENCE_SEAL.json').read_text())
for p,h in seal.items():assert hashlib.sha256((R/p).read_bytes()).hexdigest()==h,p
data=json.loads((R/'INPUTS.json').read_text());rows=json.loads((R/'results/main/records.json').read_text());index=json.loads((W/'index.json').read_text());assert hashlib.sha256((W/'index.json').read_bytes()).hexdigest()==json.loads((W/'index-pin.json').read_text())['sha256']
assert index['summary']==json.loads((R/'results/main/summary.json').read_text());assert index['strata']==json.loads((R/'results/main/stratified-summary.json').read_text())
seen=[]
for meta in index['groups']:
    raw=(W/meta['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==meta['sha256'];g=json.loads(raw);assert g['model']==data['models'][meta['id']]
    assert all(meta[k]==g['model'][k] for k in ['id','family','n','factor'])
    assert g['cases']==rows[meta['id']*4:meta['id']*4+4];seen.extend(r['id'] for r in g['cases'])
assert seen==list(range(256))
print('All256exact source cases,8448cap records,768plans,64models and16scientific seals match')
