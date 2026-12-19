'use strict';
/**
 * English lexicon "database": full-sentence pattern -> canonical Z-CALC command.
 * To add a new English phrasing, add one [regex, builder] row to RULES.
 */
const N = '(-?\\d+(?:\\.\\d+)?)';
const DATE = '(\\d{4}-\\d{1,2}-\\d{1,2}|\\d{1,2}/\\d{1,2}/\\d{4})';
const AND = '(?:and|&|,)';
const row = (src, build) => [new RegExp(`^(?:${src})$`, 'i'), build];
const nums = (s) => s.match(/-?\d+(?:\.\d+)?/g);
const LIST = '(-?\\d+(?:\\.\\d+)?(?:(?:\\s*,\\s*(?:and\\s+)?|\\s+and\\s+|\\s+)-?\\d+(?:\\.\\d+)?)+)';
const TRIG = { sine: 'sin', sin: 'sin', cosine: 'cos', cos: 'cos', tangent: 'tan', tan: 'tan' };
const BASE = { binary: 'biner', octal: 'oktal', hex: 'heksadesimal', hexadecimal: 'heksadesimal' };
const FRACTION = { half: 2, third: 3, quarter: 4, fifth: 5, tenth: 10 };
const TIMES = { double: 2, twice: 2, triple: 3 };
const LEN = '(km|m|cm)';
const DUR = '(h|min|s)';
const languageData = require('./data');

const RULES = [
  // Arithmetic words
  row(`(?:the )?product of ${N} ${AND} ${N}`, (m) => `${m[1]} * (${m[2]})`),
  row(`(?:the )?quotient of ${N} ${AND} ${N}`, (m) => `${m[1]} / (${m[2]})`),
  row(`(?:the )?difference (?:between|of) ${N} ${AND} ${N}`, (m) => `abs(${m[1]} - (${m[2]}))`),
  row(`(?:the )?remainder (?:of|when) ${N} (?:is )?divided by ${N}`, (m) => `${m[1]} mod ${m[2]}`),
  row(`${N} (?:raised )?to the power(?: of)? ${N}`, (m) => `(${m[1]})^(${m[2]})`),
  row(`(double|twice|triple)(?: of)? ${N}`, (m) => `${TIMES[m[1].toLowerCase()]} * (${m[2]})`),
  row(`(?:a |one )?(half|third|quarter|fifth|tenth) of ${N}`, (m) => `(${m[2]}) / ${FRACTION[m[1].toLowerCase()]}`),
  row(`(?:a |one )?(half|third|quarter|fifth|tenth) (plus|minus) (?:a |one )?(half|third|quarter|fifth|tenth)`,
    (m) => `1/${FRACTION[m[1].toLowerCase()]} ${m[2].toLowerCase() === 'plus' ? '+' : '-'} 1/${FRACTION[m[3].toLowerCase()]}`),
  // Percentages & finance
  row(`(?:increase|raise) ${N} by ${N}\\s*(?:%|percent)`, (m) => `(${m[1]}) * (1 + ${m[2]}/100)`),
  row(`(?:decrease|reduce) ${N} by ${N}\\s*(?:%|percent)`, (m) => `(${m[1]}) * (1 - ${m[2]}/100)`),
  row(`what (?:percent|percentage) of ${N} is ${N}`, (m) => `${m[2]} / ${m[1]} * 100`),
  row(`${N} is what (?:percent|percentage) of ${N}`, (m) => `${m[1]} / ${m[2]} * 100`),
  row(`(?:percent|percentage) change from ${N} to ${N}`, (m) => `(${m[2]} - (${m[1]})) / abs(${m[1]}) * 100`),
  row(`(?:the )?percent(?:age)? increase from ${N} to ${N}`, (m) => `(${m[2]} - (${m[1]})) / abs(${m[1]}) * 100`),
  row(`(?:the )?percent(?:age)? decrease from ${N} to ${N}`, (m) => `(${m[1]} - (${m[2]})) / abs(${m[1]}) * 100`),
  row(`${N}\\s*(?:%|percent) tip on ${N}`, (m) => `${m[2]} * ${m[1]} / 100`),
  row(`${N}\\s*(?:%|percent) (?:discount|off) (?:on |of )?${N}`, (m) => `diskon ${m[1]}% ${m[2]}`),
  row(`discount (?:of )?${N}\\s*(?:%|percent) (?:on |of |from )?${N}`, (m) => `diskon ${m[1]}% ${m[2]}`),
  row(`(simple|compound) interest.*?principal (?:of )?${N}.*?rate (?:of )?${N}\\s*%?.*?(?:time |for )(?:of )?${N} years?`,
    (m) => `bunga ${m[1].toLowerCase() === 'simple' ? 'tunggal' : 'majemuk'} ${m[2]} ${m[3]}% ${m[4]} tahun`),
  // Number theory & bases
  row(`(?:factorial of ${N}|${N} factorial)`, (m) => `${m[1] || m[2]}!`),
  row(`(?:gcd|gcf|hcf|greatest common (?:divisor|factor)) (?:of )?${N} ${AND} ${N}`, (m) => `fpb ${m[1]} ${m[2]}`),
  row(`(?:lcm|least common multiple|lowest common multiple) (?:of )?${N} ${AND} ${N}`, (m) => `kpk ${m[1]} ${m[2]}`),
  row(`(?:is )?${N} (?:is )?(?:a )?prime(?: number)?`, (m) => `${m[1]} prima`),
  row(`prime (?:factors|factorization) (?:of )?${N}`, (m) => `faktor prima ${m[1]}`),
  row(`(?:factorize|factorise|prime factorize) (?:the )?(?:number )?${N}`, (m) => `faktor prima ${m[1]}`),
  row(`(binary|octal|hex|hexadecimal) (?:of|for) ${N}`, (m) => `${m[2]} ke ${BASE[m[1].toLowerCase()]}`),
  row(`(?:convert )?${N} (?:to|into|in) (binary|octal|hex|hexadecimal)`, (m) => `${m[1]} ke ${BASE[m[2].toLowerCase()]}`),
  // Combinatorics & probability
  row(`(?:combinations? (?:of )?${N} (?:and|choose|,) ?${N}|${N} choose ${N})`, (m) => `comb(${m[1] || m[3]},${m[2] || m[4]})`),
  row(`permutations? (?:of )?${N} (?:and|,) ?${N}`, (m) => `perm(${m[1]},${m[2]})`),
  row(`probability .*?${N} (?:out )?of ${N}\\b.*`, (m) => `peluang ${m[1]} dari ${m[2]}`),
  // Logs & trig
  row(`log(?:arithm)? (?:with )?base ${N} of ${N}`, (m) => `logb(${m[1]},${m[2]})`),
  row(`(?:natural log(?:arithm)?|ln) of ${N}`, (m) => `ln(${m[1]})`),
  row(`log(?:arithm)? of ${N}`, (m) => `log(${m[1]})`),
  row(`(sine|sin|cosine|cos|tangent|tan) (?:of )?${N}(?: degrees?)?`, (m) => `${TRIG[m[1].toLowerCase()]}(${m[2]})`),
  // Statistics
  row(`(?:the )?(?:standard deviation|std dev) (?:of )?${LIST}`, (m) => `simpangan baku ${nums(m[1]).join(' ')}`),
  row(`(?:the )?variance (?:of )?${LIST}`, (m) => `varians ${nums(m[1]).join(' ')}`),
  row(`(?:the )?mode (?:of )?${LIST}`, (m) => `modus ${nums(m[1]).join(' ')}`),
  // Calculus, tables, graphs
  row(`(?:integral of|integrate) (.+?) from ${N} to ${N}`, (m) => `integral ${m[1].replace(/\s*dx$/i, '')} dari ${m[2]} sampai ${m[3]}`),
  row(`(?:make a )?table (?:of )?(.+?) from ${N} to ${N}`, (m) => `tabel ${m[1]} dari ${m[2]} sampai ${m[3]}`),
  row(`(?:graph|plot|draw)(?: of)?(?: y ?=)? (.+)`, (m) => `grafik ${m[1]}`),
  // Dates
  row(`(?:(?:how many )?days |difference )?(?:between|from) ${DATE} (?:and|to|until) ${DATE}`, (m) => `selisih ${m[1]} dan ${m[2]}`),
  // Motion word problems
  row(`.*?(?:travels?|covers?|drives?|runs?) ${N} ?${LEN} in ${N} ?${DUR}\\b.*?speed.*`,
    (m) => `fisika kecepatan jarak=${m[1]} ${m[2]} waktu=${m[3]} ${m[4]}`),
  row(`(?:find |what is )?(?:the )?speed .*?${N} ?${LEN} in ${N} ?${DUR}`,
    (m) => `fisika kecepatan jarak=${m[1]} ${m[2]} waktu=${m[3]} ${m[4]}`),
];

/** Words that make a request polite/verbose without changing its meaning. */
const FILLER = /^(?:(?:please|kindly|hey|can you|could you|would you|calculate|compute|evaluate|find|determine|tell me|give me|what is|what's|whats|how much is)\s+)+/i;

function prepare(input) {
  let s = languageData.normalizeTypingVariants(String(input ?? ''), 'en').normalize('NFKC').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  s = s.replace(/\s*\?+$/, '').replace(/(\d|\))\.$/, '$1');
  // English thousands separator (1,000 -> 1000); function arguments and matrices are left alone.
  if (!/[([]/.test(s)) s = s.replace(/\b\d{1,3}(?:,\d{3})+\b/g, (n) => n.replace(/,/g, ''));
  s = s.replace(/\bnegative (?=\d)/gi, '-');
  return s;
}

function match(input) {
  const s = prepare(input)
    .replace(/\b(meters?|metres?)\b/gi, 'm').replace(/\b(kilometers?|kilometres?)\b/gi, 'km')
    .replace(/\bhours?\b/gi, 'h').replace(/\bminutes?\b/gi, 'min').replace(/\bseconds?\b/gi, 's');
  const bare = s.replace(FILLER, '');
  for (const text of [s, bare]) {
    for (const [re, build] of RULES) {
      const m = text.match(re);
      if (m) return build(m);
    }
  }
  return null;
}

module.exports = Object.freeze({ RULES, prepare, match });
