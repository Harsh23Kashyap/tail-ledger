from pathlib import Path
from fractions import Fraction as F
import hashlib,json,sys

R=Path(__file__).resolve().parents[1]
def rational(x):return str(x.numerator)+'/'+str(x.denominator)
def law_for(model,pins):
    ids=[mask for mask in range(2**model['n']) if all((mask>>int(i))&1==bit for i,bit in pins.items())]
    total=sum(model['weights'][i] for i in ids);mu=[F(model['weights'][i],total) for i in ids]
    free=[i for i in range(model['n']) if str(i) not in pins]
    ones={i:sum((p for mask,p in zip(ids,mu) if mask>>i&1),F()) for i in free}
    nu=[]
    for mask in ids:
        p=F(1)
        for i in free:p*=ones[i] if mask>>i&1 else 1-ones[i]
        nu.append(p)
    assert sum(mu)==sum(nu)==1
    return ids,mu,nu

def run_case(case,model,data):
    ids,mu,nu=law_for(model,case['pins']);overlap=[min(a,b) for a,b in zip(mu,nu)];d=1-sum(overlap)
    residual=[max(F(),a-b)/d for a,b in zip(mu,nu)] if d else mu[:]
    assert all(a+d*r==m for a,r,m in zip(overlap,residual,mu))
    witness=[i for i,m,r in zip(ids,mu,residual) if m>r] if d else []
    budgets=[]
    for k in data['caps']:
        remaining=(1-d)**k;tail=d*remaining
        capped=[a+(1-remaining)*max(F(),m-n)+tail*m for a,m,n in zip(overlap,mu,nu)]
        tv=sum(abs(p-m) for p,m in zip(capped,mu))/2
        excess=sum((p-m for i,p,m in zip(ids,capped,mu) if i in witness),F())
        assert sum(capped)==1 and excess==tv and tv<=tail
        assert all(p+tail*(r-m)==m for p,r,m in zip(capped,residual,mu))
        budgets.append({'cap':k,'tv_exact':rational(tv),'tv':float(tv),'tail_bound_exact':rational(tail),'tail_bound':float(tail),'expected_allocated_slots_exact':rational(d*k),'expected_allocated_slots':float(d*k)})
    plans=[]
    for epsilon in data['epsilons']:
        eps=F(epsilon);bound=next((b['cap'] for b in budgets if F(b['tail_bound_exact'])<=eps),None);oracle=next((b['cap'] for b in budgets if F(b['tv_exact'])<=eps),None)
        plans.append({'epsilon':epsilon,'certified_cap':bound,'finite_law_cap':oracle,'bound_abstains':bound is None,'actual_tv_at_certified_cap':None if bound is None else budgets[bound]['tv_exact']})
    return {'id':case['id'],'model_id':model['id'],'pins':case['pins'],'states':ids,'mu_exact':list(map(rational,mu)),'nu_exact':list(map(rational,nu)),'residual_exact':list(map(rational,residual)),'d_exact':rational(d),'d':float(d),'witness_states':witness,'budgets':budgets,'plans':plans}

def summarize(records,data):
    result={'cases':len(records),'evaluated_case_caps':sum(len(r['budgets']) for r in records),'policy_decisions':sum(len(r['plans']) for r in records),'by_epsilon':{},'zero_distance_cases':sum(F(r['d_exact'])==0 for r in records),'scope':'Exact finite-support law calculations; not recursive RS2, neural or hardware execution'}
    for eps in data['epsilons']:
        chosen=[(r,next(p for p in r['plans'] if p['epsilon']==eps)) for r in records];cert=[(r,p) for r,p in chosen if p['certified_cap'] is not None];both=[(r,p) for r,p in cert if p['finite_law_cap'] is not None]
        result['by_epsilon'][eps]={'cases':len(chosen),'certified_cases':len(cert),'false_certificates':sum(F(p['actual_tv_at_certified_cap'])>F(eps) for r,p in cert),'finite_law_feasible_cases':sum(p['finite_law_cap'] is not None for r,p in chosen),'conservative_abstentions':sum(p['certified_cap'] is None and p['finite_law_cap'] is not None for r,p in chosen),'certified_mean_cap':sum(p['certified_cap'] for r,p in cert)/len(cert) if cert else None,'paired_extra_cap_vs_finite_law':sum(p['certified_cap']-p['finite_law_cap'] for r,p in both),'fixed_cap_violations':{str(k):sum(F(r['budgets'][k]['tv_exact'])>F(eps) for r in records) for k in data['fixed_caps']},'certified_caps_vs_fixed8':{'less':sum(p['certified_cap']<8 for r,p in cert),'equal':sum(p['certified_cap']==8 for r,p in cert),'more':sum(p['certified_cap']>8 for r,p in cert)}}
    return result

def main(out):
    data=json.loads((R/'INPUTS.json').read_text());out.mkdir(parents=True,exist_ok=True);records=[]
    try:
        for case in data['cases']:
            row=run_case(case,data['models'][case['model_id']],data);records.append(row)
            if len(records)%16==0:print('Computed',len(records),'/',len(data['cases']),flush=True)
        (out/'records.json').write_text(json.dumps(records,separators=(',',':'))+'\n')
        (out/'summary.json').write_text(json.dumps(summarize(records,data),indent=2)+'\n')
        (out/'COMPLETE.json').write_text(json.dumps({'complete':True,'cases':len(records),'inputs_sha256':hashlib.sha256((R/'INPUTS.json').read_bytes()).hexdigest()},indent=2)+'\n')
        print('Complete',len(records),'cases')
    except Exception as error:
        (out/'FIRST_FAILURE.json').write_text(json.dumps({'completed_cases':len(records),'error':repr(error)},indent=2)+'\n');raise

if __name__=='__main__':main(Path(sys.argv[1]) if len(sys.argv)>1 else R/'results/main')
