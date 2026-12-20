const fs = require('fs');
const path = require('path');

const lines = fs.readFileSync(path.join(__dirname, 'pages.txt'), 'utf8').split(/\r?\n/).filter(Boolean);
const rows = lines.map((l) => {
  const i = l.indexOf('\t');
  return { page: parseInt(l.slice(0, i), 10), text: l.slice(i + 1).trim() };
});

const exact = (t) => rows.find((r) => r.text === t);
const abstractRow = exact('ABSTRACT');
if (!abstractRow) throw new Error('ABSTRACT heading not found');
const offset = abstractRow.page;

const want = [
  ['abstract', 'ABSTRACT'],
  ['ch1', '1.  INTRODUCTION'],
  ['ch1.1', '1.1  Overview of Online Food Ordering'],
  ['ch1.2', '1.2  Objectives of the Project'],
  ['ch1.3', '1.3  Scope of the System'],
  ['ch1.4', '1.4  Team Members and Their Roles'],
  ['ch2', '2.  SYSTEM ANALYSIS'],
  ['ch2.1', '2.1  Study of the Existing System'],
  ['ch2.2', '2.2  The Proposed System'],
  ['ch2.3', '2.3  Feasibility Study'],
  ['ch2.4', '2.4  Software Requirement Specification'],
  ['ch2.5', '2.5  Schedule of Activities'],
  ['ch3', '3.  SYSTEM DESIGN'],
  ['ch3.1', '3.1  System Architecture'],
  ['ch3.2', '3.2  Module Description'],
  ['ch3.3', '3.3  Data Flow Diagrams'],
  ['ch3.4', '3.4  Use Case Diagram'],
  ['ch3.5', '3.5  Entity Relationship Diagram'],
  ['ch3.6', '3.6  Database Design'],
  ['ch3.7', '3.7  User Interface Design'],
  ['ch3.8', '3.8  Security Design'],
  ['ch4', '4.  IMPLEMENTATION'],
  ['ch4.1', '4.1  Technology Stack'],
  ['ch4.2', '4.2  REST API Design'],
  ['ch4.3', '4.3  Authentication and Authorisation'],
  ['ch4.4', '4.4  Order Lifecycle Management'],
  ['ch4.5', '4.5  Demonstration Data and Images'],
  ['ch4.6', '4.6  Interface Implementation'],
  ['ch5', '5.  TESTING'],
  ['ch5.1', '5.1  Testing Strategy'],
  ['ch5.2', '5.2  Test Cases and Results'],
  ['ch5.3', '5.3  Defects and Observations'],
  ['ch6', '6.  CONCLUSION AND FUTURE SCOPE'],
  ['ch6.1', '6.1  Conclusion'],
  ['ch6.2', '6.2  Limitations of the System'],
  ['ch6.3', '6.3  Future Scope'],
  ['bib', 'BIBLIOGRAPHY'],
];

const map = {};
const missing = [];

const wantNum = ['t1.1', 't2.1', 't2.2', 't2.3', 't3.1', 't3.2', 't3.3', 't3.4', 't3.5', 't4.1', 't4.2', 't4.3', 't5.1'];
const figNum = ['f3.1', 'f3.2', 'f3.3', 'f3.4', 'f3.5', 'f3.6', 'f4.1'];

want.forEach(([key, text]) => {
  const r = rows.find((x) => x.text === text) || rows.find((x) => x.text.startsWith(text) && x.page >= offset);
  if (!r) return missing.push(text);
  map[key] = r.page - offset + 1;
});

wantNum.forEach((k) => {
  const label = 'Table ' + k.slice(1) + ':';
  const r = rows.find((x) => x.text.startsWith(label) && x.page >= offset);
  if (r) map[k] = r.page - offset + 1; else missing.push(label);
});

figNum.forEach((k) => {
  const label = 'Figure ' + k.slice(1) + ':';
  const r = rows.find((x) => x.text.startsWith(label) && x.page >= offset);
  if (r) map[k] = r.page - offset + 1; else missing.push(label);
});

fs.writeFileSync(path.join(__dirname, 'page-map.json'), JSON.stringify(map, null, 2));
console.log('offset:', offset, '| entries:', Object.keys(map).length);
if (missing.length) console.log('MISSING:', missing.join(' | '));
