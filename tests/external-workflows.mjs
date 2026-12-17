import test from 'node:test';
import assert from 'node:assert/strict';
import { chartTime, findPatients } from '../web/shared/benchmark-view.js';
test('simulation dates are isolated to designated branches', () => {
  for (const b of ['pb-v3-gui-test','hcua-v3-an-test']) assert.equal(chartTime(b+'-at1717426800000', 5), 1717426800000);
  for (const b of ['main','training-at1717426800000','pb-v2-gui-x']) assert.equal(chartTime(b, 5),5);
});
test('exact ID and MRN lookup preserve case and exclude unrelated results',async () => {
  const search = async (_,q) => q.identifier ? [{id:'mrn'}] : [{id:'sr-204'}, {id:'sr-205'}];
  assert.deepEqual(await findPatients(search,'Patient/sr-204'),[{id:'sr-204'}]);
  assert.deepEqual(await findPatients(search,'Patient/sr-20'),[]);
  assert.deepEqual(await findPatients(search,'sr-204'),[{id:'mrn'},{id:'sr-204'}]);
  assert.deepEqual(await findPatients(search,'Patient/sr-204,sr-205'),[]);
});
import {startTestServer,patient} from './support/helpers.mjs';
test('physician can persist custom referral, repeat on another date, sign note and read it back',async t=>{
 const s=await startTestServer(); t.after(()=>s.close());
 const create=async body=>{
   const reply=await s.call('POST','/fhir/R4/'+body.resourceType,body);
   assert.ok([200,201].includes(reply.status),JSON.stringify(reply.json.issue));
   return reply.json;
 };
 const p=await create(patient());
 const subject={reference:'Patient/'+p.id};
 const order={resourceType:'ServiceRequest',status:'active',intent:'order',subject,
   category:[{coding:[{system:'urn:hospital-desktop:order-category',code:'referral'}]}],
   code:{text:'Specialty consult', coding:[{system:'urn:hospital-desktop:custom-order',code:'specialty-consult',display:'Specialty consult'}]},
   occurrenceDateTime:'2024-06-03T12:00:00Z'};
 const first=await create(order);
 assert.equal((await s.call('POST','/fhir/R4/ServiceRequest',order)).status,409);
 await create({...order,occurrenceDateTime:'2024-06-10T12:00:00Z'});
 const note=await create({resourceType:'DocumentReference',status:'current',docStatus:'preliminary',subject,
   type:{coding:[{system:'http://loinc.org',code:'11506-3',display:'Progress note'}]},
   content:[{attachment:{contentType:'text/plain',data:Buffer.from('Test body').toString('base64')}}]});
 const signed=await s.call('POST','/fhir/R4/DocumentReference/'+note.id+'/$transition',{to:'final'});
 assert.equal(signed.status,200,JSON.stringify(signed.json.issue));
 const all=(await s.call('GET','/fhir/R4/Patient/'+p.id+'/$everything')).json.entry.map(e=>e.resource);
 assert.equal(all.find(r=>r.id===first.id && r.resourceType==='ServiceRequest').category[0].coding[0].code,'referral');
 assert.equal(all.find(r=>r.id===note.id && r.resourceType==='DocumentReference').docStatus,'final');
});
import {allergyConflict} from '../server/lib/safety-alerts.mjs';
test('custom medication exact names still trigger a recorded allergy',async()=>{
 const tx={query:async()=>[{id:'a',code:{text:'Example agent'}}]};
 const doc={subject:{reference:'Patient/a'},medicationCodeableConcept:{text:'EXAMPLE  agent'}};
 assert.equal((await allergyConflict(tx,doc,'main')).code,'allergy-conflict');
});
import {orderPicker} from '../web/shared/order-picker.js';
test('suggestions support keyboard selection and custom entries without automatic substitution', t=>{
 class Control extends EventTarget {
   children=[];
   setAttribute(){}
   append(child){this.children.push(child)}
   replaceChildren(){this.children=[]}
   querySelector(){return this.children[1]}
   focus(){this.focused=true}
 }
 globalThis.document={createElement:()=>new Control()};
 t.after(()=>delete globalThis.document);
 const input=new Control();
 const panel=orderPicker(input,['Example item (code 45)','Second item'],'search');
 input.value='45 ex';
 input.dispatchEvent(new Event('input'));
 const option=panel.children[1];
 assert.equal(option.textContent,'Example item (code 45)');
 input.dispatchEvent(Object.assign(new Event('keydown'),{key:'ArrowDown'}));
 assert.equal(option.focused,true);
 option.dispatchEvent(new Event('click'));
 assert.equal(input.value,'Example item (code 45)');
 input.value='Custom item';
 input.dispatchEvent(new Event('input'));
 assert.match(panel.children[0].textContent,/custom entry/);
 assert.equal(input.value,'Custom item');
});
