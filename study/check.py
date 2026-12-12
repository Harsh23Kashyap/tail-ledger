"""Independent probability-flow validation, using no runner imports."""
from pathlib import Path
from fractions import Fraction as Q
from itertools import product
import hashlib,json,sys

R=Path(__file__).resolve().parents[1]
def check_weights(model):
    n=model['n'];expected=[]
    for mask in range(1<<n):
        bits=[int(c) for c in format(mask,f'0{n}b')[::-1]]
        w=(1+bits[0])*(3-2*bits[-1])
        if model['parity_factor']:
            if sum(bits)%2==0:w*=model['factor']
        else:
            for e in model['interactions']:
                if (bits[e['a']]==bits[e['b']])==e['equal']:w*=model['factor']
        expected.append(w)
    assert model['weights']==expected and all(w>0 for w in expected)

def validate(folder):
    data=json.loads((R/'INPUTS.json').read_text());records=json.loads((folder/'records.json').read_text());assert len(records)==len(data['cases'])==256
    assert len(data['models'])==64 and {(m['family'],m['n'],m['factor']) for m in data['models']}==set(product(range(8),[6,8],[1,2,4,8]))
    for m in data['models']:check_weights(m)
    for case,row in zip(data['cases'],records):
        assert case['id']==row['id'];m=data['models'][case['model_id']];condition={int(i):v for i,v in case['pins'].items()}
        states=[i for i in range(1<<m['n']) if all((i//(1<<p))%2==v for p,v in condition.items())];assert states==row['states']
        mass=[Q(m['weights'][i],sum(m['weights'][j] for j in states)) for i in states];assert mass==list(map(Q,row['mu_exact']))
        marg=[]
        for bit in range(m['n']):marg.append(sum((p for state,p in zip(states,mass) if state//2**bit%2),Q()))
        draft=[]
        for state in states:
            p=Q(1)
            for bit in range(m['n']):p*=marg[bit] if state//2**bit%2 else 1-marg[bit]
            draft.append(p)
        assert draft==list(map(Q,row['nu_exact']))
        accepted=[b*min(Q(1),a/b) for a,b in zip(mass,draft)]
        unresolved=1-sum(accepted);d=unresolved;assert d==Q(row['d_exact'])
        success=[a*max(Q(),1-b/a) for a,b in zip(mass,draft)];failure=1-sum(success);assert sum(success)==d
        residual=[s/d for s in success] if d else mass[:];assert residual==list(map(Q,row['residual_exact']))
        for k,b in enumerate(row['budgets']):
            assert b['cap']==k
            distribution=[p+unresolved*a for p,a in zip(accepted,mass)]
            assert sum(distribution)==1 and all(x>=0 for x in distribution)
            tv=sum(abs(p-a) for p,a in zip(distribution,mass))/2;assert tv==Q(b['tv_exact']);assert unresolved==Q(b['tail_bound_exact']);assert tv<=unresolved
            repaired=[p+unresolved*r for p,r in zip(accepted,residual)];assert repaired==mass
            event=[state for state,p,a in zip(states,distribution,mass) if p>a];assert event==row['witness_states'] or not tv
            assert sum((p-a for state,p,a in zip(states,distribution,mass) if state in row['witness_states']),Q())==tv
            assert Q(b['expected_allocated_slots_exact'])==d*k
            assert b['tv']==float(tv) and b['tail_bound']==float(unresolved)
            accepted=[p+unresolved*s for p,s in zip(accepted,success)];unresolved*=failure
        for p in row['plans']:
            tolerance=Q(p['epsilon']);cert=next((b['cap'] for b in row['budgets'] if Q(b['tail_bound_exact'])<=tolerance),None);oracle=next((b['cap'] for b in row['budgets'] if Q(b['tv_exact'])<=tolerance),None)
            assert p['certified_cap']==cert and p['finite_law_cap']==oracle
            if cert is not None:assert Q(row['budgets'][cert]['tv_exact'])<=tolerance
        if (case['id']+1)%16==0:print('Checked',case['id']+1,flush=True)
    done=json.loads((folder/'COMPLETE.json').read_text());assert done['complete'] and done['cases']==256 and done['inputs_sha256']==hashlib.sha256((R/'INPUTS.json').read_bytes()).hexdigest()
    summary=json.loads((folder/'summary.json').read_text());assert summary['cases']==256 and summary['evaluated_case_caps']==8448 and summary['policy_decisions']==768
    for eps,result in summary['by_epsilon'].items():
        plans=[next(p for p in r['plans'] if p['epsilon']==eps) for r in records];cert=[p for p in plans if p['certified_cap'] is not None]
        expected={'cases':256,'certified_cases':len(cert),'false_certificates':0,'finite_law_feasible_cases':sum(p['finite_law_cap'] is not None for p in plans),'conservative_abstentions':sum(p['certified_cap'] is None and p['finite_law_cap'] is not None for p in plans),'certified_mean_cap':sum(p['certified_cap'] for p in cert)/len(cert) if cert else None,'paired_extra_cap_vs_finite_law':sum(p['certified_cap']-p['finite_law_cap'] for p in cert),'fixed_cap_violations':{str(k):sum(Q(r['budgets'][k]['tv_exact'])>Q(eps) for r in records) for k in [0,1,2,4,8,16,32]},'certified_caps_vs_fixed8':{name:sum(compare(p['certified_cap'],8) for p in cert) for name,compare in [('less',lambda a,b:a<b),('equal',lambda a,b:a==b),('more',lambda a,b:a>b)]}}
        assert result==expected
    print('All8448finite output laws, residual repairs, witness events and768policydecisions independently validated')

if __name__=='__main__':validate(Path(sys.argv[1]) if len(sys.argv)>1 else R/'results/main')
