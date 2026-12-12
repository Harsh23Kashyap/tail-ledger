from pathlib import Path
import hashlib,json
R=Path(__file__).resolve().parents[1];W=R/'website';(W/'cases').mkdir(parents=True,exist_ok=True)
inputs=json.loads((R/'INPUTS.json').read_text());rows=json.loads((R/'results/main/records.json').read_text())
index={'groups':[],'families':[m['name'] for m in inputs['models'][::8]],'summary':json.loads((R/'results/main/summary.json').read_text()),'strata':json.loads((R/'results/main/stratified-summary.json').read_text()),'source':'https://arxiv.org/abs/2511.07869v1'}
for m in inputs['models']:
    data={'model':m,'cases':rows[m['id']*4:m['id']*4+4]};raw=(json.dumps(data,separators=(',',':'))+'\n').encode();name=f"cases/model-{m['id']:02d}.json";(W/name).write_bytes(raw)
    index['groups'].append({'file':name,'sha256':hashlib.sha256(raw).hexdigest(),'id':m['id'],'family':m['family'],'n':m['n'],'factor':m['factor']})
raw=(json.dumps(index,separators=(',',':'))+'\n').encode();(W/'index.json').write_bytes(raw);(W/'index-pin.json').write_text(json.dumps({'sha256':hashlib.sha256(raw).hexdigest()})+'\n');print('Projected256exact source cases in64model groups')
