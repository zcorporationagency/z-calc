'use strict';

/** Matematika diskrit: teori bilangan, himpunan, logika, graf, dan barisan. */
const Big = require('./lib/bigint-combinatorics');
const { ZError } = require('../utils/guard');

function scalar(value) {
  const text = String(value).trim();
  if (!text) throw new ZError('Elemen himpunan tidak boleh kosong');
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) return text.slice(1, -1);
  if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) {
    const number = Number(text);
    if (!Number.isFinite(number)) throw new ZError('Elemen numerik himpunan harus finite');
    return Object.is(number, -0) ? 0 : number;
  }
  if (!/^[\p{L}_][\p{L}\p{N}_-]*$/u.test(text)) throw new ZError(`Elemen himpunan tidak valid: ${text}`);
  return text;
}

function elementKey(value) {
  return typeof value === 'number' ? `number:${value}` : `string:${value}`;
}

function parseSet(token) {
  const match = String(token).trim().match(/^\{([\s\S]*)\}$/);
  if (!match) throw new ZError('Himpunan harus ditulis dengan kurung kurawal, contoh {1, 2, 3}');
  const body = match[1].trim();
  if (!body || body === '∅') return [];
  const values = body.split(/[,;\n]/).map(scalar);
  const unique = new Map();
  for (const value of values) unique.set(elementKey(value), value);
  return [...unique.values()];
}

function parseSetPair(text) {
  const matches = [...String(text).matchAll(/\{[^{}]*\}/g)];
  if (matches.length !== 2) throw new ZError('Operasi himpunan membutuhkan tepat dua himpunan, contoh: gabungan {1,2} dan {2,3}');
  return [parseSet(matches[0][0]), parseSet(matches[1][0])];
}

function formatSet(values) {
  if (!values.length) return '∅';
  return `{${values.map(value => typeof value === 'string' ? value : String(value)).join(', ')}}`;
}

function setOperation(type, left, right) {
  const rightKeys = new Set(right.map(elementKey));
  const leftKeys = new Set(left.map(elementKey));
  if (type === 'union') return [...left, ...right.filter(value => !leftKeys.has(elementKey(value)))];
  if (type === 'intersection') return left.filter(value => rightKeys.has(elementKey(value)));
  if (type === 'difference') return left.filter(value => !rightKeys.has(elementKey(value)));
  if (type === 'symmetric-difference') return [
    ...left.filter(value => !rightKeys.has(elementKey(value))),
    ...right.filter(value => !leftKeys.has(elementKey(value))),
  ];
  if (type === 'subset') return left.every(value => rightKeys.has(elementKey(value)));
  throw new ZError('Operasi himpunan tidak dikenal');
}

function tokenizeLogic(expression) {
  const source = String(expression).trim();
  const tokens = [];
  const pattern = /\s*(<->|↔|->|→|&&|\|\||[()!~&|^]|\b(?:not|and|or|xor|implies|iff)\b|[A-Za-z][A-Za-z0-9_]*)\s*/igy;
  let offset = 0;
  while (offset < source.length) {
    pattern.lastIndex = offset;
    const match = pattern.exec(source);
    if (!match) throw new ZError(`Token logika tidak dikenal dekat: ${source.slice(offset, offset + 16)}`);
    const raw = match[1];
    const lower = raw.toLowerCase();
    const normalized = ({
      not: 'NOT', '!': 'NOT', '~': 'NOT',
      and: 'AND', '&&': 'AND', '&': 'AND',
      or: 'OR', '||': 'OR', '|': 'OR',
      xor: 'XOR', '^': 'XOR',
      implies: 'IMPLIES', '->': 'IMPLIES', '→': 'IMPLIES',
      iff: 'IFF', '<->': 'IFF', '↔': 'IFF',
      '(': '(', ')': ')',
    })[lower] || raw;
    tokens.push(normalized);
    offset = pattern.lastIndex;
  }
  return tokens;
}

function parseLogic(expression) {
  const tokens = tokenizeLogic(expression);
  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];
  function primary() {
    if (peek() === 'NOT') { take(); return { type: 'not', value: primary() }; }
    if (peek() === '(') {
      take();
      const node = iff();
      if (take() !== ')') throw new ZError('Kurung tutup hilang pada ekspresi logika');
      return node;
    }
    const value = take();
    if (!value || !/^[A-Za-z][A-Za-z0-9_]*$/.test(value)) throw new ZError('Diharapkan proposisi, negasi, atau tanda kurung');
    return { type: 'variable', name: value };
  }
  function and() {
    let node = primary();
    while (peek() === 'AND') { take(); node = { type: 'and', left: node, right: primary() }; }
    return node;
  }
  function xor() {
    let node = and();
    while (peek() === 'XOR') { take(); node = { type: 'xor', left: node, right: and() }; }
    return node;
  }
  function or() {
    let node = xor();
    while (peek() === 'OR') { take(); node = { type: 'or', left: node, right: xor() }; }
    return node;
  }
  function implication() {
    const left = or();
    if (peek() === 'IMPLIES') { take(); return { type: 'implies', left, right: implication() }; }
    return left;
  }
  function iff() {
    let node = implication();
    while (peek() === 'IFF') { take(); node = { type: 'iff', left: node, right: implication() }; }
    return node;
  }
  if (!tokens.length) throw new ZError('Ekspresi logika kosong');
  const ast = iff();
  if (index !== tokens.length) throw new ZError(`Token logika berlebih: ${tokens[index]}`);
  const operators = new Set(['NOT', 'AND', 'OR', 'XOR', 'IMPLIES', 'IFF']);
  const variables = [...new Set(tokens.filter(token => !operators.has(token) && /^[A-Za-z][A-Za-z0-9_]*$/.test(token)))].sort();
  if (!variables.length) throw new ZError('Ekspresi harus memuat sedikitnya satu proposisi');
  if (variables.length > 8) throw new ZError('Tabel kebenaran dibatasi hingga 8 proposisi (256 baris)');
  return { ast, variables };
}

function evaluateLogic(node, values) {
  if (node.type === 'variable') return Boolean(values[node.name]);
  if (node.type === 'not') return !evaluateLogic(node.value, values);
  const left = evaluateLogic(node.left, values);
  const right = evaluateLogic(node.right, values);
  if (node.type === 'and') return left && right;
  if (node.type === 'or') return left || right;
  if (node.type === 'xor') return left !== right;
  if (node.type === 'implies') return !left || right;
  if (node.type === 'iff') return left === right;
  throw new ZError('Node ekspresi logika tidak dikenal');
}

function truthTable(expression) {
  const { ast, variables } = parseLogic(expression);
  const rows = [];
  const rowCount = 2 ** variables.length;
  for (let mask = 0; mask < rowCount; mask++) {
    const values = Object.fromEntries(variables.map((name, index) => [name, Boolean(mask & (1 << (variables.length - index - 1)))]));
    rows.push({ ...values, result: evaluateLogic(ast, values) });
  }
  return { variables, rows };
}

function parseGraphEdges(text) {
  const edges = [];
  const edgeKeys = new Set();
  const vertices = new Set();
  const pattern = /([\p{L}_][\p{L}\p{N}_]*)\s*(?:--?|—|↔)\s*([\p{L}_][\p{L}\p{N}_]*)/gu;
  for (const match of String(text).matchAll(pattern)) {
    const left = match[1], right = match[2];
    const key = [left, right].sort().join('\u0000');
    if (edgeKeys.has(key)) continue;
    edgeKeys.add(key);
    vertices.add(left);
    vertices.add(right);
    if (edges.length >= 1000 || vertices.size > 1000) {
      throw new ZError('Graf dibatasi hingga 1.000 simpul dan 1.000 sisi');
    }
    edges.push([left, right]);
  }
  if (!edges.length) throw new ZError('Graf harus memuat daftar sisi, contoh A-B, B-C, C-D');
  return edges;
}


function parseAdvancedGraphEdges(text) {
  const source = String(text);
  const directedByMode = /\b(?:berarah|directed)\b/i.test(source);
  const weightedByMode = /\b(?:berbobot|weighted|dijkstra|minimum\s+spanning\s+tree|pohon\s+merentang\s+minimum)\b/i.test(source);
  const pattern = /([\p{L}_][\p{L}\p{N}_]*)\s*(-->|->|→|--|—|↔|-)\s*([\p{L}_][\p{L}\p{N}_]*)(?:\s*(?::\s*|\(\s*)([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)(?:\s*\))?)?/giu;
  const edges = [], vertices = new Set(), seen = new Set();
  for (const match of source.matchAll(pattern)) {
    const from = match[1], to = match[3];
    const directed = directedByMode || ['->', '-->', '→'].includes(match[2]);
    const hasWeight = match[4] !== undefined;
    if (weightedByMode && !hasWeight) throw new ZError(`Graf berbobot memerlukan bobot pada sisi ${from}-${to}, contoh ${from}->${to}:2`);
    const weight = hasWeight ? Number(match[4]) : 1;
    if (!Number.isFinite(weight) || weight < 0) throw new ZError('Bobot graf harus finite dan tidak negatif untuk Dijkstra');
    const key = directed ? `${from}\u0000${to}\u0000${weight}` : `${[from, to].sort().join('\u0000')}\u0000${weight}`;
    if (seen.has(key)) continue;
    seen.add(key); vertices.add(from); vertices.add(to);
    if (edges.length >= 10000 || vertices.size > 1000) throw new ZError('Graf lanjutan dibatasi hingga 1.000 simpul dan 10.000 sisi');
    edges.push({ from, to, weight, directed });
  }
  if (!edges.length) throw new ZError('Graf lanjutan harus memuat sisi, contoh: A->B:2, B->C:3');
  return { edges, directed: edges.some(edge => edge.directed), weighted: weightedByMode || edges.some(edge => edge.weight !== 1), vertices: [...vertices] };
}

function advancedAdjacency(graph, weak = false) {
  const adjacency = new Map(graph.vertices.map(vertex => [vertex, []]));
  for (const edge of graph.edges) {
    adjacency.get(edge.from).push({ vertex: edge.to, weight: edge.weight });
    if (!edge.directed || weak) adjacency.get(edge.to).push({ vertex: edge.from, weight: edge.weight });
  }
  return adjacency;
}

function advancedShortestPath(graph, start, goal) {
  const adjacency = advancedAdjacency(graph);
  if (!adjacency.has(start) || !adjacency.has(goal)) throw new ZError('Simpul awal atau tujuan tidak ditemukan pada graf');
  const distance = new Map(graph.vertices.map(vertex => [vertex, Infinity]));
  const previous = new Map(), visited = new Set();
  distance.set(start, 0);
  while (visited.size < graph.vertices.length) {
    let current = null, best = Infinity;
    for (const vertex of graph.vertices) if (!visited.has(vertex) && distance.get(vertex) < best) {
      current = vertex; best = distance.get(vertex);
    }
    if (current === null) break;
    if (current === goal) break;
    visited.add(current);
    for (const edge of adjacency.get(current)) {
      if (visited.has(edge.vertex)) continue;
      const candidate = best + edge.weight;
      if (candidate < distance.get(edge.vertex)) {
        distance.set(edge.vertex, candidate);
        previous.set(edge.vertex, current);
      }
    }
  }
  if (!Number.isFinite(distance.get(goal))) return null;
  const path = [];
  for (let cursor = goal; cursor !== undefined; cursor = previous.get(cursor)) {
    path.push(cursor);
    if (cursor === start) break;
  }
  path.reverse();
  return { path, distance: distance.get(goal) };
}

function graphDegreeAdvanced(graph, vertex) {
  if (!graph.vertices.includes(vertex)) throw new ZError(`Simpul ${vertex} tidak ditemukan pada graf`);
  let incoming = 0, outgoing = 0;
  for (const edge of graph.edges) {
    if (edge.from === vertex) outgoing++;
    if (edge.to === vertex) incoming++;
    if (!edge.directed && edge.from !== edge.to) {
      if (edge.to === vertex) outgoing++;
      if (edge.from === vertex) incoming++;
    }
  }
  return { inDegree: incoming, outDegree: outgoing, totalDegree: graph.directed ? incoming + outgoing : outgoing };
}

function topologicalOrder(graph) {
  if (!graph.directed) throw new ZError('Urutan topologis hanya berlaku untuk graf berarah');
  const adjacency = advancedAdjacency(graph), indegree = new Map(graph.vertices.map(vertex => [vertex, 0]));
  for (const edge of graph.edges) indegree.set(edge.to, indegree.get(edge.to) + 1);
  const queue = graph.vertices.filter(vertex => indegree.get(vertex) === 0).sort();
  const order = [];
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head]; order.push(current);
    for (const edge of adjacency.get(current)) {
      indegree.set(edge.vertex, indegree.get(edge.vertex) - 1);
      if (indegree.get(edge.vertex) === 0) queue.push(edge.vertex);
    }
  }
  return order.length === graph.vertices.length ? order : null;
}

function minimumSpanningTree(graph) {
  if (graph.directed) throw new ZError('Minimum spanning tree hanya didukung untuk graf tak berarah');
  const parent = new Map(graph.vertices.map(vertex => [vertex, vertex]));
  const find = vertex => {
    let root = vertex;
    while (parent.get(root) !== root) root = parent.get(root);
    while (parent.get(vertex) !== vertex) { const next = parent.get(vertex); parent.set(vertex, root); vertex = next; }
    return root;
  };
  const selected = [], sorted = [...graph.edges].sort((a, b) => a.weight - b.weight || a.from.localeCompare(b.from) || a.to.localeCompare(b.to));
  let totalWeight = 0;
  for (const edge of sorted) {
    const left = find(edge.from), right = find(edge.to);
    if (left === right) continue;
    parent.set(left, right); selected.push(edge); totalWeight += edge.weight;
    if (!Number.isFinite(totalWeight)) throw new ZError('Total bobot spanning tree mengalami overflow');
    if (selected.length === graph.vertices.length - 1) break;
  }
  return { edges: selected, totalWeight, connected: graph.vertices.length <= 1 || selected.length === graph.vertices.length - 1 };
}

function graphData(edges) {
  const adjacency = new Map();
  const addVertex = name => { if (!adjacency.has(name)) adjacency.set(name, new Set()); };
  for (const [left, right] of edges) {
    addVertex(left); addVertex(right);
    adjacency.get(left).add(right);
    adjacency.get(right).add(left);
  }
  return adjacency;
}

function graphDegree(edges, vertex) {
  const adjacency = graphData(edges);
  if (!adjacency.has(vertex)) throw new ZError(`Simpul ${vertex} tidak ditemukan pada graf`);
  const loops = edges.filter(([left, right]) => left === vertex && right === vertex).length;
  return adjacency.get(vertex).size + loops;
}

function graphConnected(edges) {
  const adjacency = graphData(edges);
  const vertices = [...adjacency.keys()];
  const visited = new Set([vertices[0]]);
  const queue = [vertices[0]];
  for (let head = 0; head < queue.length; head++) {
    const vertex = queue[head];
    for (const neighbor of adjacency.get(vertex)) {
      if (!visited.has(neighbor)) { visited.add(neighbor); queue.push(neighbor); }
    }
  }
  return { connected: visited.size === vertices.length, vertices: vertices.length, componentsVisited: visited.size };
}

function shortestPath(edges, start, goal) {
  const adjacency = graphData(edges);
  if (!adjacency.has(start) || !adjacency.has(goal)) throw new ZError('Simpul awal atau tujuan tidak ditemukan pada graf');
  const queue = [[start]], visited = new Set([start]);
  for (let head = 0; head < queue.length; head++) {
    const path = queue[head];
    const last = path[path.length - 1];
    if (last === goal) return path;
    for (const next of adjacency.get(last)) {
      if (!visited.has(next)) { visited.add(next); queue.push([...path, next]); }
    }
  }
  return null;
}

function parseSequence(text, kind) {
  const getRaw = name => {
    const match = String(text).match(new RegExp(`\\b${name}\\s*=\\s*([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+))`, 'i'));
    if (!match) throw new ZError(`Parameter ${name}= wajib diisi`);
    return match[1];
  };
  const rawA = getRaw('a'), rawN = getRaw('n');
  const rawStep = kind === 'arithmetic' ? (String(text).match(/\b(?:d|b|beda)\s*=\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))/i) || [])[1] : getRaw('r');
  if (rawStep === undefined) throw new ZError('Parameter d= atau b= wajib diisi');
  const n = Number(rawN);
  if (!Number.isSafeInteger(n) || n < 1 || n > 1000) throw new ZError('Jumlah suku n harus integer antara 1 dan 1000');

  const integerMode = [rawA, rawN, rawStep].every(value => /^[+-]?\d+$/.test(value));
  if (integerMode) {
    const A = Big.integer(rawA, 'a'), N = Big.integer(rawN, 'n');
    const step = Big.integer(rawStep, kind === 'arithmetic' ? 'd' : 'r');
    const terms = [];
    let sum;
    if (kind === 'arithmetic') {
      for (let index = 0; index < n; index++) terms.push(Big.integer(A + BigInt(index) * step, 'Suku barisan'));
      sum = Big.integer(N * (2n * A + (N - 1n) * step) / 2n, 'Jumlah barisan');
    } else {
      let value = A;
      for (let index = 0; index < n; index++) {
        terms.push(Big.integer(value, 'Suku barisan'));
        value = Big.integer(value * step, 'Suku barisan');
      }
      sum = step === 1n ? Big.integer(A * N, 'Jumlah barisan')
        : Big.integer(A * (step ** N - 1n) / (step - 1n), 'Jumlah barisan');
    }
    return {
      a: Big.compact(A), n,
      ...(kind === 'arithmetic' ? { d: Big.compact(step) } : { r: Big.compact(step) }),
      terms: terms.map(Big.compact), sum: Big.compact(sum), exact: true,
    };
  }

  const a = Number(rawA), step = Number(rawStep);
  if (!Number.isFinite(a) || !Number.isFinite(step)) throw new ZError('Parameter barisan harus finite');
  let terms, sum;
  if (kind === 'arithmetic') {
    terms = Array.from({ length: n }, (_, index) => a + index * step);
    sum = n * (2 * a + (n - 1) * step) / 2;
  } else {
    terms = Array.from({ length: n }, (_, index) => a * (step ** index));
    sum = step === 1 ? a * n : a * (step ** n - 1) / (step - 1);
  }
  if (!Number.isFinite(sum) || terms.some(value => !Number.isFinite(value))) throw new ZError('Barisan menghasilkan overflow numerik');
  return {
    a, n,
    ...(kind === 'arithmetic' ? { d: step } : { r: step }),
    terms, sum, exact: false,
  };
}

module.exports = {
  name: 'matematika_diskrit',
  description: 'Teori bilangan, himpunan, logika proposisional, graf sederhana, barisan, kombinasi, dan permutasi',
  keywords: [
    'fpb', 'kpk', 'kombinasi', 'permutasi', 'faktorial', 'diskrit',
    'himpunan', 'gabungan himpunan', 'irisan himpunan', 'selisih himpunan', 'subset', 'himpunan bagian',
    'tabel kebenaran', 'logika proposisional', 'proposisi', 'graf', 'simpul', 'sisi graf', 'derajat simpul', 'lintasan terpendek', 'graf terhubung', 'graf berarah', 'graf berbobot', 'directed graph', 'weighted graph', 'dijkstra', 'shortest path', 'lintasan terpendek', 'topological sort', 'urutan topologis', 'minimum spanning tree', 'pohon merentang minimum',
  ],
  patterns: [
    { re: /\b(?:fpb|kpk|kombinasi|permutasi)\b/i, w: 7 },
    { re: /\b(?:gabungan|irisan|selisih)\s+himpunan\b|\bbeda\s+setangkup\s+himpunan\b|\b(?:gabungan|irisan|selisih)\s+(?:dari\s+)?\{[^{}]*\}|\b(?:union|intersection|difference|symmetric\s+difference)\s+\{[^{}]*\}\s+(?:and|,|&)\s+\{/i, w: 18 },
    { re: /\b(?:tabel\s+kebenaran|logika\s+proposisional)\b/i, w: 18 },
    { re: /\b(?:derajat\s+simpul|lintasan\s+terpendek|graf\s+terhubung|graf\s+berarah|graf\s+berbobot|directed\s+graph|weighted\s+graph|dijkstra|shortest\s+path|urutan\s+topologis|topological\s+sort|minimum\s+spanning\s+tree)\b/i, w: 25 },
    { re: /\bdiskrit\s+barisan\s+(?:aritmetika|geometri)\b(?=.*\ba\s*=)(?=.*\bn\s*=)/i, w: 60 },
  ],
  formulas: {
    fpb: 'FPB(a,b) = gcd(a,b)',
    kpk: 'KPK(a,b) = |a×b| / FPB(a,b)',
    kombinasi: 'C(n,k) = n! / (k!(n-k)!)',
    permutasi: 'P(n,k) = n! / (n-k)!',
    arithmetic: 'Uₙ = a + (n−1)d',
    geometric: 'Uₙ = a·rⁿ⁻¹',
  },
  functions: {
    gcd: ([a, b]) => Big.gcd(a, b),
    lcm: ([a, b]) => Big.lcm(a, b),
    comb: ([n, k]) => Big.combinations(n, k),
    perm: ([n, k]) => Big.permutations(n, k),
  },
  solve(input) {
    const source = String(input);
    const low = source.toLowerCase();

    if (/\bfpb\b/.test(low) || /\bkpk\b/.test(low) || /\b(?:kombinasi|permutasi)\b/.test(low)) {
      const values = Big.parsePair(source, /\bfpb\b/.test(low) ? 'FPB' : /\bkpk\b/.test(low) ? 'KPK' : 'Kombinasi/permutasi');
      if (/\bfpb\b/.test(low)) {
        const value = Big.gcd(values[0], values[1]);
        return { formula: ['FPB menggunakan algoritma Euclid'], subst: `FPB(${values[0]}, ${values[1]})`, steps: [`FPB = ${value}`], result: value, verificationSpec: { kind: 'integer-discrete', context: { operation: 'gcd', a: String(values[0]), b: String(values[1]) } } };
      }
      if (/\bkpk\b/.test(low)) {
        const value = Big.lcm(values[0], values[1]);
        return { formula: ['KPK(a,b)=|a×b|/FPB(a,b)'], subst: `KPK(${values[0]}, ${values[1]})`, steps: [`KPK = ${value}`], result: value, verificationSpec: { kind: 'integer-discrete', context: { operation: 'lcm', a: String(values[0]), b: String(values[1]) } } };
      }
      const type = /\bkombinasi\b/.test(low) ? 'kombinasi' : 'permutasi';
      const value = type === 'kombinasi' ? Big.combinations(values[0], values[1]) : Big.permutations(values[0], values[1]);
      const formula = type === 'kombinasi' ? 'C(n,k)=n!/(k!(n-k)!)' : 'P(n,k)=n!/(n-k)!';
      return { formula: [formula], subst: `n=${values[0]}, k=${values[1]}`, steps: [`${type} = ${value}`], result: value, verificationSpec: { kind: 'integer-combinatorics', context: { operation: type === 'kombinasi' ? 'combination' : 'permutation', n: String(values[0]), k: String(values[1]) } } };
    }

    const setType = /\b(?:beda\s+setangkup|symmetric\s+difference)\b/i.test(low) ? 'symmetric-difference'
      : /\b(?:gabungan|union)\b/i.test(low) ? 'union'
        : /\b(?:irisan|intersection)\b/i.test(low) ? 'intersection'
          : /\b(?:selisih|difference)\b/i.test(low) ? 'difference'
            : /\b(?:subset|himpunan\s+bagian)\b/i.test(low) ? 'subset' : null;
    if (setType) {
      const [left, right] = parseSetPair(source);
      const result = setOperation(setType, left, right);
      const label = ({ union: 'Gabungan', intersection: 'Irisan', difference: 'Selisih', 'symmetric-difference': 'Beda setangkup', subset: 'Uji subset' })[setType];
      const formula = setType === 'union' ? 'A ∪ B' : setType === 'intersection' ? 'A ∩ B' : setType === 'difference' ? 'A \\ B' : setType === 'symmetric-difference' ? 'A △ B' : 'A ⊆ B';
      return { formula: [formula], subst: `A=${formatSet(left)}, B=${formatSet(right)}`, steps: [`${label} dihitung berdasarkan elemen unik`], result: setType === 'subset' ? (result ? 'BENAR' : 'SALAH') : formatSet(result), resultLines: [setType === 'subset' ? (result ? 'BENAR: A merupakan subset B' : 'SALAH: A bukan subset B') : formatSet(result)] };
    }

    const truthMatch = source.match(/^(?:buat\s+)?(?:tabel\s+kebenaran|truth\s+table|logika\s+proposisional)\s+(.+)$/i);
    if (truthMatch) {
      const table = truthTable(truthMatch[1]);
      const header = [...table.variables, 'hasil'];
      const lines = [header.join(' | '), ...table.rows.map(row => [...table.variables.map(name => row[name] ? 'T' : 'F'), row.result ? 'T' : 'F'].join(' | '))];
      return { formula: ['Evaluasi semua kombinasi nilai kebenaran'], subst: truthMatch[1], steps: [`${table.variables.length} proposisi menghasilkan ${table.rows.length} kombinasi`], result: table.rows, resultLines: lines };
    }

    if (/\b(?:graf\s+(?:berarah|berbobot)|directed\s+graph|weighted\s+graph|dijkstra|shortest\s+path|lintasan\s+terpendek|urutan\s+topologis|topological\s+sort|minimum\s+spanning\s+tree|pohon\s+merentang\s+minimum)\b/i.test(low)) {
      const graph = parseAdvancedGraphEdges(source);
      const endpoints = source.match(/\b(?:dari|from)\s+([\p{L}_][\p{L}\p{N}_]*)\s+(?:ke|to)\s+([\p{L}_][\p{L}\p{N}_]*)/iu);
      if (/\b(?:dijkstra|shortest\s+path|lintasan\s+terpendek)\b/i.test(low)) {
        if (!endpoints) throw new ZError('Sebutkan simpul awal dan tujuan, contoh: dijkstra dari A ke D pada graf berbobot A-B:2, B-D:3');
        const path = advancedShortestPath(graph, endpoints[1], endpoints[2]);
        if (!path) return { formula: ['Dijkstra untuk bobot nonnegatif'], subst: `${endpoints[1]} → ${endpoints[2]}`, steps: ['Tidak ditemukan lintasan pada graf terarah yang diberikan'], result: null, resultLines: ['TIDAK ADA LINTASAN'] };
        return { formula: ['Dijkstra untuk graf berbobot nonnegatif'], subst: `${endpoints[1]} → ${endpoints[2]}`, steps: [`Jalur minimum memiliki ${path.path.length - 1} sisi`, `Total bobot = ${path.distance}`], result: path, resultLines: [`Lintasan: ${path.path.join(' → ')}`, `Total bobot: ${path.distance}`], notes: ['Dijkstra mensyaratkan bobot sisi tidak negatif.'] };
      }
      if (/\b(?:urutan\s+topologis|topological\s+sort)\b/i.test(low)) {
        const order = topologicalOrder(graph);
        return { formula: ['Topological ordering dengan algoritma Kahn'], subst: `${graph.vertices.length} simpul`, steps: [order ? 'Semua simpul dapat diurutkan' : 'Graf mengandung siklus terarah'], result: order, resultLines: [order ? order.join(' → ') : 'TIDAK ADA: graf berisi siklus'] };
      }
      if (/\b(?:minimum\s+spanning\s+tree|pohon\s+merentang\s+minimum)\b/i.test(low)) {
        const tree = minimumSpanningTree(graph);
        return { formula: ['Kruskal minimum spanning tree'], subst: `${graph.vertices.length} simpul, ${graph.edges.length} sisi`, steps: [`Total bobot terpilih = ${tree.totalWeight}`], result: tree, resultLines: tree.edges.map(edge => `${edge.from} — ${edge.to}: ${edge.weight}`).concat([`Total: ${tree.totalWeight}`, tree.connected ? 'Graf terhubung' : 'Graf tidak terhubung; forest minimum ditampilkan']) };
      }
      const vertexMatch = source.match(/\b(?:simpul|vertex)\s+([\p{L}_][\p{L}\p{N}_]*)/iu);
      if (vertexMatch && /\b(?:derajat|degree)\b/i.test(low)) {
        const degree = graphDegreeAdvanced(graph, vertexMatch[1]);
        return { formula: ['Derajat masuk dan keluar pada graf berarah'], subst: `Simpul ${vertexMatch[1]}`, steps: [`in-degree=${degree.inDegree}`, `out-degree=${degree.outDegree}`], result: degree, resultLines: [`In-degree: ${degree.inDegree}`, `Out-degree: ${degree.outDegree}`, `Total degree: ${degree.totalDegree}`] };
      }
      return {
        formula: ['Representasi graf berarah/berbobot'],
        subst: `${graph.vertices.length} simpul dan ${graph.edges.length} sisi`,
        steps: [`Jenis graf: ${graph.directed ? 'berarah' : 'tak berarah'}`, `Pembobotan: ${graph.weighted ? 'berbobot' : 'tak berbobot'}`],
        result: graph,
        resultLines: graph.edges.map(edge => `${edge.from} ${edge.directed ? '→' : '—'} ${edge.to} (${edge.weight})`),
      };
    }

    if (/\b(?:graf|graph)\b/i.test(low) && /\b(?:derajat|degree|lintasan|path|terhubung|connected)\b/i.test(low)) {
      const edges = parseGraphEdges(source);
      if (/\b(?:derajat|degree)\b/i.test(low)) {
        const vertexMatch = source.match(/\b(?:simpul|vertex)\s+([\p{L}_][\p{L}\p{N}_]*)/iu);
        if (!vertexMatch) throw new ZError('Sebutkan simpul yang akan dihitung, contoh: derajat simpul A pada graf A-B, B-C');
        const degree = graphDegree(edges, vertexMatch[1]);
        return { formula: ['deg(v) = jumlah sisi yang incident pada v'], subst: `Simpul ${vertexMatch[1]}`, steps: [`Terdapat ${degree} sisi yang incident pada simpul ${vertexMatch[1]}`], result: degree };
      }
      if (/\b(?:lintasan|path)\b/i.test(low)) {
        const pathMatch = source.match(/\b(?:dari|from)\s+([\p{L}_][\p{L}\p{N}_]*)\s+(?:ke|to)\s+([\p{L}_][\p{L}\p{N}_]*)/iu);
        if (!pathMatch) throw new ZError('Format lintasan: lintasan dari A ke D pada graf A-B, B-C, C-D');
        const path = shortestPath(edges, pathMatch[1], pathMatch[2]);
        return { formula: ['Lintasan terpendek dihitung dengan BFS pada graf tak berarah'], subst: `${pathMatch[1]} → ${pathMatch[2]}`, steps: ['Pencarian breadth-first search'], result: path ? path.join(' → ') : 'Tidak ada lintasan', resultLines: [path ? path.join(' → ') : 'Tidak ada lintasan'] };
      }
      const connected = graphConnected(edges);
      return { formula: ['Graf terhubung jika setiap pasangan simpul dihubungkan oleh lintasan'], subst: `${connected.vertices} simpul`, steps: [`BFS mengunjungi ${connected.componentsVisited} simpul`], result: connected.connected ? 'TERHUBUNG' : 'TIDAK TERHUBUNG' };
    }

    const sequenceMatch = low.match(/\b(?:diskrit\s+)?barisan\s+(aritmetika|geometri)\b/);
    if (sequenceMatch) {
      const kind = sequenceMatch[1] === 'aritmetika' ? 'arithmetic' : 'geometric';
      const sequence = parseSequence(source, kind);
      const params = kind === 'arithmetic' ? `a=${sequence.a}, d=${sequence.d}, n=${sequence.n}` : `a=${sequence.a}, r=${sequence.r}, n=${sequence.n}`;
      return {
        formula: [kind === 'arithmetic' ? 'Uₙ = a + (n−1)d; Sₙ = n(2a+(n−1)d)/2' : 'Uₙ = a·rⁿ⁻¹; Sₙ = a(rⁿ−1)/(r−1) untuk r ≠ 1'],
        subst: params,
        steps: [`Dihitung ${sequence.n} suku dengan ${sequence.exact ? 'aritmetika integer eksak' : 'aritmetika Number'}`],
        result: sequence.terms,
        resultLines: [`Suku: ${sequence.terms.join(', ')}`, `Jumlah: ${sequence.sum}`],
        notes: sequence.exact ? ['Hasil dihitung menggunakan BigInt untuk parameter integer.'] : ['Hasil menggunakan floating-point Number.'],
      };
    }

    throw new ZError('Jenis operasi matematika diskrit belum dikenali');
  },
};
