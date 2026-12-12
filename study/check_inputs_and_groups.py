from pathlib import Path
from fractions import Fraction as F
from itertools import combinations
import json,sys

R=Path(__file__).resolve().parents[1]
def main(folder):
    data=json.loads((R/'INPUTS.json').read_text());rows=json.loads((folder/'records.json').read_text());summary=json.loads((folder/'summary.json').read_text());strata=json.loads((folder/'stratified-summary.json').read_text())
    for m in data['models']:
        n=m['n'];f=m['family'];actual={(e['a'],e['b'],e['equal']) for e in m['interactions']}
        if f in [1,2,6]:pairs=[(i,i+1) for i in range(n-1)]+([(0,n-1)] if f in [2,6] else [])
        elif f==3:pairs=[(0,i) for i in range(1,n)]
        elif f==4:pairs=[(i,i+1) for i in range(0,n,2)]
        elif f==5:pairs=[(i,j) for i,j in combinations(range(n),2) if i//(n//2)==j//(n//2)]
        else:pairs=[]
        assert actual=={(a,b,False if f==6 and idx%2 else True) for idx,(a,b) in enumerate(pairs)};assert m['parity_factor']==(f==7)
    pinning=[{}, {'0':0,'1':0},{'0':0,'1':1},{'0':1,'1':1}]
    assert [(c['id'],c['model_id'],c['pins']) for c in data['cases']]==[(4*m+i,m,p) for m in range(64) for i,p in enumerate(pinning)]
    assert summary['zero_distance_cases']==sum(F(r['d_exact'])==0 for r in rows)
    for r in rows:
        assert r['d']==float(F(r['d_exact']))
        for p in r['plans']:
            cap=p['certified_cap'];assert p['bound_abstains']==(cap is None)
            assert p['actual_tv_at_certified_cap']==(None if cap is None else r['budgets'][cap]['tv_exact'])
        assert all(b['expected_allocated_slots']==float(F(b['expected_allocated_slots_exact'])) for b in r['budgets'])
        plans=sorted(r['plans'],key=lambda p:F(p['epsilon']))
        for field in ['certified_cap','finite_law_cap']:
            caps=[p[field] if p[field] is not None else 33 for p in plans];assert caps==sorted(caps,reverse=True)
    categories=[strata['all']]+[group for dimension in ['by_family','by_n','by_pinning'] for group in strata[dimension].values()]
    for dimension,key in [('by_family','family'),('by_n','n'),('by_pinning',None)]:
        groups=strata[dimension];assert sorted(i for group in groups.values() for i in group['case_ids'])==list(range(256))
        for value,group in groups.items():
            assert group['case_ids']==[r['id'] for r in rows if (data['models'][r['model_id']][key] if key else r['id']%4)==int(value)]
    for group in categories:
        subset=[rows[i] for i in group['case_ids']]
        for eps,reported in group['by_epsilon'].items():
            plans=[(r,next(p for p in r['plans'] if p['epsilon']==eps)) for r in subset];accepted=[(r,p) for r,p in plans if p['certified_cap'] is not None]
            assert reported['cases']==len(subset) and reported['certified']==reported['jointly_certified_cases_for_slot_comparison']==len(accepted)
            assert reported['fixed8_violations']==sum(F(r['budgets'][8]['tv_exact'])>F(eps) for r in subset)
            assert reported['finite_law_feasible']==sum(p['finite_law_cap'] is not None for r,p in plans)
            assert reported['false_certificates']==0
            assert reported['conservative_abstentions']==sum(p['certified_cap'] is None and p['finite_law_cap'] is not None for r,p in plans)
            sums=[sum((F(r['d_exact'])*p['certified_cap'] for r,p in accepted),F()),sum((F(r['d_exact'])*8 for r,p in accepted),F())]
            for prefix,total in zip(['adaptive','fixed8'],sums):
                assert F(reported[prefix+'_allocated_slot_sum_exact'])==total
                assert reported[prefix+'_mean_allocated_slots']==(float(total/len(accepted)) if accepted else None)
    print('All input topologies/pinnings, planner monotonicity, scalar projections and registered strata checked')

if __name__=='__main__':main(Path(sys.argv[1]) if len(sys.argv)>1 else R/'results/main')
