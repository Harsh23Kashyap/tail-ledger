from pathlib import Path
import json

R=Path(__file__).resolve().parents[1]
FAMILIES=['Independent','Path','Ring','Star','Disjoint pairs','Two cliques','Mixed ring','Parity interaction']
def build():
    models=[];cases=[]
    for family in range(8):
        for n in [6,8]:
            for factor in [1,2,4,8]:
                edges=[]
                if family in [1,2,6]:edges=[(i,i+1) for i in range(n-1)]
                if family in [2,6]:edges.append((0,n-1))
                if family==3:edges=[(0,i) for i in range(1,n)]
                if family==4:edges=[(i,i+1) for i in range(0,n,2)]
                if family==5:edges=[(i,j) for i in range(n) for j in range(i+1,n) if (i<n//2)==(j<n//2)]
                interactions=[{'a':a,'b':b,'equal':not(family==6 and i%2)} for i,(a,b) in enumerate(edges)]
                weights=[]
                for mask in range(2**n):
                    bits=[(mask>>i)&1 for i in range(n)]
                    exponent=sum((bits[e['a']]==bits[e['b']])==e['equal'] for e in interactions)
                    if family==7:exponent=int(sum(bits)%2==0)
                    weights.append((2 if bits[0] else 1)*(3 if not bits[-1] else 1)*factor**exponent)
                model={'id':len(models),'family':family,'name':FAMILIES[family],'n':n,'factor':factor,'interactions':interactions,'parity_factor':family==7,'weights':weights};models.append(model)
                for pins in [{},{'0':0,'1':0},{'0':0,'1':1},{'0':1,'1':1}]:cases.append({'id':len(cases),'model_id':model['id'],'pins':pins})
    return {'models':models,'cases':cases,'caps':list(range(33)),'epsilons':['1/1000','1/100','1/20'],'worker_cap':32,'fixed_caps':[0,1,2,4,8,16,32],'primary_epsilon':'1/100','primary_fixed_cap':8,'population':'Full declared authored factorial; no outcome-based selection'}

if __name__=='__main__':
    data=build();(R/'INPUTS.json').write_text(json.dumps(data,separators=(',',':'))+'\n');print(len(data['models']),'models',len(data['cases']),'conditioned cases')
