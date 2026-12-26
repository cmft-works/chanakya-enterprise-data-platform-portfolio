// Build PBIP as plain UTF-8 files. Source data is only ever a base64 JSON literal.
// User-controlled strings never become executable DAX or M.
import {validDate} from './data.mjs';

const fabric = 'https://developer.microsoft.com/json-schemas/fabric/';
const schema = (name, version = '1.0.0') => fabric + name + '/' + version + '/schema.json';
const reportSchema = (name, version) => schema('item/report/definition/' + name, version);
const formats = new Map([
  ['number', '#,0.##'], ['currency', '$#,0.00;($#,0.00);$0.00'], ['percent', '0.00%']
]);
const operations = new Map([['avg', 'AVERAGE'], ['sum', 'SUM'], ['distinct', 'DISTINCTCOUNTNOBLANK']]);

function encode(rows) {
  const data = new TextEncoder().encode(JSON.stringify(rows));
  const chunks = [];
  for (let i = 0; i < data.length; i += 16384) {
    chunks.push(String.fromCharCode(...data.subarray(i, i + 16384)));
  }
  return btoa(chunks.join(''));
}

function modelFor(rows, metrics, dimensions) {
  // Tabular names are case-insensitive and measures cannot collide with columns.
  const used = new Set();
  function reserve(label, fallback) {
    const base = String(label ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} _-]/gu, ' ')
      .replace(/\s+/g, ' ').trim().slice(0, 80) || fallback;
    let name = base;
    for (let n = 2; used.has(name.toUpperCase()); n++) name = base + ' ' + n;
    used.add(name.toUpperCase());
    return name;
  }

  const names = new Map(metrics.map(m => [m.id, reserve(m.label, 'Metric')]));
  if (names.size !== metrics.length) throw Error('Duplicate measure IDs');
  const numeric = new Set(metrics.filter(m => ['sum', 'avg'].includes(m.op)).map(m => m.column));
  const source = [...new Set([...dimensions, ...metrics.filter(m => m.op !== 'count').map(m => m.column)])];
  const fields = new Map();
  const columns = source.map((key, i) => {
    if (typeof key !== 'string' || !Object.hasOwn(rows[0], key)) throw Error('Unknown Power BI column');
    const name = reserve(used.has(key.toUpperCase()) ? 'Raw ' + key : key, 'Field');
    fields.set(key, name);
    return {
      name, sourceColumn: 'c' + i, description: 'Source field: ' + key,
      dataType: numeric.has(key) ? 'double' : 'string', summarizeBy: 'none',
      isHidden: !dimensions.includes(key)
    };
  });
  const matrix = rows.map(row => source.map(key => {
    const value = row[key];
    if (value == null || value === '') return null;
    if (numeric.has(key)) {
      if (!Number.isFinite(value)) throw Error('Expected numeric values for ' + key);
      return value;
    }
    if (String(value).length > 32766) throw Error('A text cell exceeds the Power BI text limit');
    return String(value);
  }));
  const types = columns.map(c => c.sourceColumn + ' = nullable ' +
    (c.dataType === 'double' ? 'number' : 'text')).join(', ');
  // Keep individual M literals short even for a multi-megabyte CSV.
  const chunks = encode(matrix).match(/.{1,16000}/g);
  const expression = [
    'let',
    '    Source = Text.Combine({',
    ...chunks.map((chunk, i) => '        "' + chunk + '"' + (i === chunks.length - 1 ? '' : ',')),
    '    }),',
    '    Snapshot = Json.Document(Binary.FromText(Source, BinaryEncoding.Base64)),',
    '    Result = Table.FromRows(Snapshot, type table [' + types + '])',
    'in',
    '    Result'
  ];
  const measures = metrics.map(m => {
    if (!formats.has(m.format) || !(m.op === 'count' || operations.has(m.op))) {
      throw Error('Unsupported measure format or operation');
    }
    const dax = m.op === 'count' ? "COUNTROWS('Snapshot')" :
      operations.get(m.op) + "('Snapshot'[" + fields.get(m.column) + '])';
    const expression = m.op === 'distinct' ? 'COALESCE(' + dax + ', 0)' : dax;
    return {name: names.get(m.id), expression, formatString: formats.get(m.format)};
  });
  const table = {
    name: 'Snapshot', columns, measures,
    partitions: [{name: 'Snapshot', mode: 'import', source: {type: 'm', expression}}]
  };
  const database = {
    name: 'Dashboard', compatibilityLevel: 1600,
    model: {culture: 'en-US', defaultPowerBIDataSourceVersion: 'powerBI_V3',
      sourceQueryCulture: 'en-US', tables: [table]}
  };
  return {database, fields, names};
}

function projection(type, name) {
  const expression = {Expression: {SourceRef: {Entity: 'Snapshot'}}, Property: name};
  return {field: {[type]: expression}, queryRef: 'Snapshot.' + name, nativeQueryRef: name};
}

export function powerBI({rows, metrics, dimensions, primary, group, title, date}) {
  if (!rows?.length || !metrics?.some(m => m.id === primary) || !dimensions?.includes(group)) {
    throw Error('Power BI needs data, a selected metric and a grouping field');
  }
  let month;
  if (date && dimensions.includes(date)) {
    month = 'Calendar month';
    while (Object.hasOwn(rows[0], month)) month += ' key';
    rows = rows.map(row => ({...row, [month]: validDate(row[date]) ? row[date].slice(0, 7) : null}));
    dimensions = [...dimensions, month];
    if (group === date) group = month;
  }
  const {database, fields, names} = modelFor(rows, metrics, dimensions);
  const files = {};
  const put = (path, data) => { files[path] = JSON.stringify(data, null, 2) + '\n'; };
  put('Dashboard.pbip', {
    $schema: schema('pbip/pbipProperties'), version: '1.0',
    artifacts: [{report: {path: 'Dashboard.Report'}}], settings: {enableAutoRecovery: true}
  });
  for (const type of ['Report', 'SemanticModel']) {
    put('Dashboard.' + type + '/.platform', {
      $schema: schema('gitIntegration/platformProperties', '2.0.0'),
      metadata: {type, displayName: 'Dashboard'},
      config: {version: '2.0', logicalId: crypto.randomUUID()}
    });
  }
  put('Dashboard.SemanticModel/definition.pbism', {
    $schema: schema('item/semanticModel/definitionProperties'), version: '1.0', settings: {}
  });
  put('Dashboard.SemanticModel/model.bim', database);
  put('Dashboard.Report/definition.pbir', {
    $schema: schema('item/report/definitionProperties', '2.0.0'), version: '4.0',
    datasetReference: {byPath: {path: '../Dashboard.SemanticModel'}}
  });
  const root = 'Dashboard.Report/definition/';
  put(root + 'version.json', {$schema: reportSchema('versionMetadata'), version: '2.0.0'});
  put(root + 'report.json', {$schema: reportSchema('report', '2.1.0'), themeCollection: {}});
  const page = 'Overview';
  put(root + 'pages/pages.json', {
    $schema: reportSchema('pagesMetadata'), pageOrder: [page], activePageName: page
  });
  const base = root + 'pages/' + page + '/';
  put(base + 'page.json', {
    $schema: reportSchema('page', '2.0.0'), name: page,
    displayName: String(title || 'Overview').replace(/[\x00-\x1f]/g,' ').trim().slice(0, 80) || 'Overview',
    displayOption: 'FitToPage', width: 1280, height: 720
  });
  let z = 0;
  function visual(name, visualType, queryState, x, y, width, height) {
    put(base + 'visuals/' + name + '/visual.json', {
      $schema: reportSchema('visualContainer'), name,
      position: {x, y, width, height, z, tabOrder: z},
      visual: {visualType, query: {queryState}}
    });
    z++;
  }
  const category = projection('Column', fields.get(group));
  const measures = [primary, ...metrics.map(m => m.id).filter(id => id !== primary)]
    .map(id => projection('Measure', names.get(id)));
  const cards = measures.slice(0, 4);
  const step = Math.floor(1248 / cards.length);
  cards.forEach((measure, i) => {
    visual('KPI' + i, 'cardVisual', {Data: {projections: [measure]}}, 24 + i * step, 20, step - 16, 132);
  });
  const showTrend = month && month !== group;
  visual('Distribution', month === group ? 'lineChart' : 'clusteredColumnChart', {
    Category: {projections: [{...category, active: true}]}, Y: {projections: [measures[0]]}
  }, 24, 172, 740, showTrend ? 252 : 524);
  if (showTrend) {
    visual('Trend', 'lineChart', {
      Category: {projections: [{...projection('Column', fields.get(month)), active: true}]},
      Y: {projections: [measures[0]]}
    }, 24, 444, 740, 252);
  }
  visual('Breakdown', 'tableEx', {
    Values: {projections: [category, ...measures]}
  }, 784, 172, 472, 524);
  return files;
}
