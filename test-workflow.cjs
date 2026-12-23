const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runInNewContext } = require('node:vm');
const file = path.join(__dirname, 'lead-routing.json');
const flow = JSON.parse(fs.readFileSync(file,'utf8'));
function evaluate(name, input) {
  const node = flow.nodes.find(n => n.name === name);
  const code = '(function () {\n' + node.parameters.jsCode + '\n})()';
  const items = runInNewContext(code, { $json: input }, {timeout: 1000});
  return JSON.parse(JSON.stringify(items[0].json));
}
const validate = body => evaluate('Validate Lead Data', { body });
const classify = lead => evaluate('Classify Lead & Set Next Action', lead);
const sample = name => validate(JSON.parse(fs.readFileSync(path.join(__dirname, 'example-' + name + '.json'),'utf8')));
assert.deepEqual(sample('incomplete').missingFields, ['email','phone']);
assert.equal(sample('complete').isValid, true);
assert.equal(classify(sample('complete')).priority, 'Hoch');
assert.equal(sample('tally').isValid, true);
assert.equal(classify(sample('tally')).priority, 'Mittel');
assert.equal(sample('tally').source, 'Tally Form');
const lead = {name: 'Demo Lead', email: 'demo@example.com', phone: '+1 202 555 0142', interest: 'Krankenversicherung'};
const valid = validate(lead);
assert.equal(valid.isValid, true);
assert.equal(valid.source, 'Unknown');
const partial = validate({ name: lead.name, interest: lead.interest });
assert.equal(partial.isValid, false);
assert.deepEqual(partial.missingFields, ['email', 'phone']);
assert.deepEqual(validate({}).missingFields, ['name','interest','email','phone']);
const tally = validate({data:{fields:[
  {label: 'name', value: ' Demo Lead '}, {label:'email', value:lead.email},
  {label:'phone',value:lead.phone}, {label:'interest', value:['choice-1'],
  options:[{id:'choice-1', text:lead.interest}]}
]}});
assert.equal(tally.isValid, true);
assert.equal(tally.name, lead.name);
assert.equal(tally.source, 'Tally Form');
assert.equal(tally.interest, lead.interest);
for (const [interest, category, priority, action] of [
  ['BU','Berufsunfähigkeit','Hoch','Sofort'],
  ['Berufsunfähigkeit','Berufsunfähigkeit','Hoch','Sofort'],
  ['KRANKENversicherung','Krankenversicherung','Hoch','Sofort'],
  ['Altersvorsorge','Altersvorsorge','Mittel','Heute'],
  ['Rente','Altersvorsorge','Mittel','Heute'],
  ['Gewerbe','Gewerbeversicherung','Hoch','Sofort'],
  ['Reise','Allgemein','Normal','24 Stunden'],
  ['Rente und Gewerbe','Altersvorsorge','Mittel','Heute']
]) {
  const result = classify(validate({...lead,interest}));
  assert.equal(result.category,category);
  assert.equal(result.priority,priority);
  assert.equal(result.status,'new');
  assert.ok(result.nextAction.includes(action));
}
const branches = flow.connections.If.main;
assert.equal(branches[0][0].node, 'Classify Lead & Set Next Action');
assert.equal(branches[1][0].node, 'incomplete lead Alert');
assert.equal(flow.connections['save in google sheets'].main[0][0].node, 'save contact in hubspot');
console.log('Passed: input validation, Tally dropdowns, eight classification cases and branch wiring.');
