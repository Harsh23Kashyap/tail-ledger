import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fraction,encode,add,subtract,numeric,atState,verdict,plan,review,statesCSV,budgetsCSV} from '../website/engine.mjs';
const root=new URL('../',import.meta.url),read=p=>JSON.parse(fs.readFileSync(new URL(p,root)));
const index=read('website/index.json');let laws=0,entries=0,decisions=0;
for(const meta of index.groups){const g=read('website/'+meta.file);
  for(let pin=0;pin<4;pin++){const r=g.cases[pin];
    assert(Math.abs(numeric(r.d_exact)-r.d)<1e-14);
    for(let cap=0;cap<33;cap++){
      const b=r.budgets[cap];assert(Math.abs(numeric(b.tail_bound_exact)-b.tail_bound)<1e-14);
      let total='0/1',positive='0/1';
      for(let i=0;i<r.states.length;i++){const s=atState(r,cap,i);total=add(fraction(total),fraction(s.output));if(fraction(s.delta)[0]>0n)positive=add(fraction(positive),fraction(s.delta));entries++;}
      assert.equal(total,'1/1');assert.equal(positive,encode(fraction(b.tv_exact)));laws++;
      for(const epsilon of ['1/1000','1/100','1/20']){const p=plan(r,epsilon),v=verdict(r,cap,epsilon);assert.equal(v.finite_law_meets,p.finite_law_cap!==null&&cap>=p.finite_law_cap);assert.equal(v.sufficient_bound_meets,p.certified_cap!==null&&cap>=p.certified_cap);decisions++;}
    }
    const out=review(g,pin,8,'1/100','Manual budget','literal <note> & "quote"');assert.deepEqual(out.saved_case,r);assert.deepEqual(out.model,g.model);assert.equal(out.review_note,'literal <note> & "quote"');
    assert.equal(budgetsCSV(r).trim().split('\n').length,34);
    const csv=statesCSV(g,pin,8).trim().split('\n').slice(1);assert.equal(csv.length,r.states.length);
    for(let i=0;i<csv.length;i++){const fields=csv[i].split(',');assert.equal(fields[2],r.mu_exact[i]);assert.equal(fields[4],atState(r,8,i).output);}
  }
  if((meta.id+1)%8===0)console.log('Checked models',meta.id+1);
}
assert.equal(laws,8448);console.log('All',laws,'exact laws,',entries,'state probabilities and',decisions,'tolerance decisions match saved evidence');
