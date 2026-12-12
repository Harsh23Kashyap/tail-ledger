"""Registered strata and allocated-slot accounting from saved exact laws."""
from pathlib import Path
from fractions import Fraction as F
import json,sys

R=Path(__file__).resolve().parents[1]
def analyze(folder):
    data=json.loads((R/'INPUTS.json').read_text());rows=json.loads((folder/'records.json').read_text())
    def group(selected):
        result={'case_ids':[r['id'] for r in selected],'by_epsilon':{}}
        for eps in data['epsilons']:
            pairs=[(r,next(p for p in r['plans'] if p['epsilon']==eps)) for r in selected];cert=[(r,p) for r,p in pairs if p['certified_cap'] is not None]
            adaptive=sum((F(r['d_exact'])*p['certified_cap'] for r,p in cert),F());fixed=sum((F(r['d_exact'])*8 for r,p in cert),F())
            result['by_epsilon'][eps]={'cases':len(pairs),'certified':len(cert),'finite_law_feasible':sum(p['finite_law_cap'] is not None for r,p in pairs),'fixed8_violations':sum(F(r['budgets'][8]['tv_exact'])>F(eps) for r,p in pairs),'false_certificates':sum(F(r['budgets'][p['certified_cap']]['tv_exact'])>F(eps) for r,p in cert),'conservative_abstentions':sum(p['certified_cap'] is None and p['finite_law_cap'] is not None for r,p in pairs),'jointly_certified_cases_for_slot_comparison':len(cert),'adaptive_allocated_slot_sum_exact':str(adaptive),'fixed8_allocated_slot_sum_exact':str(fixed),'adaptive_mean_allocated_slots':float(adaptive/len(cert)) if cert else None,'fixed8_mean_allocated_slots':float(fixed/len(cert)) if cert else None}
        return result
    report={'all':group(rows),'by_family':{str(f):group([r for r in rows if data['models'][r['model_id']]['family']==f]) for f in range(8)},'by_n':{str(n):group([r for r in rows if data['models'][r['model_id']]['n']==n]) for n in [6,8]},'by_pinning':{str(i):group([r for r in rows if r['id']%4==i]) for i in range(4)},'scope':'Exact authored census and one-batch expected allocated slots dK; excludes enumeration/planning costs and is not wall time or recursive sampler round complexity.'}
    (folder/'stratified-summary.json').write_text(json.dumps(report,indent=2)+'\n');print('Saved registered family/size/pinning strata and exact allocated-slot sums')

if __name__=='__main__':analyze(Path(sys.argv[1]) if len(sys.argv)>1 else R/'results/main')
