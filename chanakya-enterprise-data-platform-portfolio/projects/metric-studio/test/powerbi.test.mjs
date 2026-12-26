import test from 'node:test';
import assert from 'node:assert/strict';
import {powerBI} from '../dist/powerbi.mjs';
import {model, sample} from '../dist/data.mjs';

const options = {
  rows: [{Region:'West', Revenue:125, Discount:0.2}, {Region:'West',Revenue: null, Discount:0.1}],
  metrics: [
    {id:'revenue',label:'Revenue',column:'Revenue',op:'sum',format:'currency'},
    {id:'discount',label:'Mean discount',column:'Discount',op:'avg',format:'percent'},
    {id:'orders',label:'Orders',column:null,op:'count',format:'number'},
    {id:'regions',label:'Regions',column:'Region',op:'distinct',format:'number'}
  ],
  primary:'discount',dimensions:['Region'],group:'Region',title:'Sales in the West'
};
const filesFor = input => Object.fromEntries(Object.entries(powerBI(input)).map(([k,v]) => [k,JSON.parse(v)]));
const tableFor = files => files['Dashboard.SemanticModel/model.bim'].model.tables[0];
function snapshot(table) {
  const source = table.partitions[0].source.expression.join('\n');
  const payload = Array.from(source.matchAll(/"([A-Za-z0-9+/=]+)"/g), x => x[1]).join('');
  return JSON.parse(Buffer.from(payload, 'base64').toString('utf8'));
}

test('PBIP manifest resolves to the model and every bound visual field exists', () => {
  const files = filesFor(options);
  const report = files['Dashboard.pbip'].artifacts[0].report.path;
  const model = files[report + '/definition.pbir'].datasetReference.byPath.path.slice(3);
  assert.ok(files[model + '/definition.pbism']);
  const table = files[model + '/model.bim'].model.tables[0];
  assert.deepEqual(snapshot(table), [['West',125,0.2],['West',null,0.1]]);
  assert.deepEqual(table.measures.map(m=>m.expression),[
    "SUM('Snapshot'[Raw Revenue])","AVERAGE('Snapshot'[Discount])","COUNTROWS('Snapshot')",
    "COALESCE(DISTINCTCOUNTNOBLANK('Snapshot'[Region]), 0)"
  ]);
  const pages = report + '/definition/pages/';
  const page = pages + files[pages+'pages.json'].activePageName + '/';
  assert.equal(files[page+'page.json'].displayName, options.title);
  const visuals = Object.keys(files).filter(path => path.startsWith(page+'visuals/'));
  assert.equal(visuals.length, 6);
  for (const path of visuals) {
    const {visual,position} = files[path];
    assert.ok(position.x + position.width <= 1280 && position.y + position.height <= 720);
    const state = visual.query.queryState;
    for (const {projections} of Object.values(state)) for (const {field} of projections) {
      const ref = field.Column ?? field.Measure;
      assert.equal(ref.Expression.SourceRef.Entity, table.name);
      assert.ok((field.Column ? table.columns : table.measures).some(x => x.name === ref.Property));
    }
    if (state.Y) assert.equal(state.Y.projections[0].field.Measure.Property,'Mean discount');
  }
});

test('Power Query snapshot round-trips Unicode and isolates hostile text from expressions', () => {
  const key = 'x]) + HACK("bad") //';
  const label = '🚀 ఆదాయం\n"#(lf)"';
  const files = filesFor({...options,rows:[{Region:label, [key]:2}],
    metrics:[{...options.metrics[0],column:key,label:key}],primary:'revenue'});
  const table = tableFor(files);
  assert.deepEqual(snapshot(table), [[label,2]]);
  assert.ok(!table.partitions[0].source.expression.join('').includes(label));
  assert.match(table.measures[0].expression, /^SUM\('Snapshot'\[[a-zA-Z0-9 _-]+\]\)$/);
});

test('Large snapshots preserve every row across M string chunks', () => {
  for (const kind of ['sales','rescue']) {
    const rows = sample(kind);
    const {metrics,dimensions} = model(rows,kind);
    const table = tableFor(filesFor({rows,metrics,dimensions,primary:metrics[0].id,group:'Region'}));
    const matrix = snapshot(table);
    assert.equal(matrix.length,rows.length);
    assert.deepEqual(matrix.map(r=>r[dimensions.length]),rows.map(r=>r[metrics[0].column]));
    assert.ok(table.partitions[0].source.expression.every(x=>x.length<17000));
  }
});

test('Invalid selection, non-finite numbers and unknown operations cannot produce a model', () => {
  for (const patch of [{rows:[]},{group:'unknown'},{primary:'unknown'},
    {rows:[{...options.rows[0],Revenue:Infinity}]},
    {metrics:[{...options.metrics[1], op:'MAX'}]}]) {
    assert.throws(()=>powerBI({...options,...patch}));
  }
});

test('Date grouping uses calendar months, preserving source dates for drill-down', () => {
  const rows = [{Date:'2026-01-02',Region:'East',Value:100},{Date:'2026-01-23',Region:'West',Value:25}];
  const schema = model(rows);
  const args = {...schema,rows,primary:'m0'};
  const files = filesFor({...args,group:'Date'});
  const chartPath = 'Dashboard.Report/definition/pages/Overview/visuals/';
  const {visual} = files[chartPath+'Distribution/visual.json'];
  assert.equal(visual.visualType,'lineChart');
  assert.equal(visual.query.queryState.Category.projections[0].field.Column.Property,'Calendar month');
  assert.deepEqual(snapshot(tableFor(files)).map(row=>row[2]),['2026-01','2026-01']);
  const grouped = filesFor({...args,group:'Region'});
  assert.equal(grouped[chartPath+'Trend/visual.json'].visual.visualType,'lineChart');
});
