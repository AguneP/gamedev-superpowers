import { buildScaffolds, type PlainCodeStep, type PlainCodeWalkthrough } from './build-scaffolds';
import { CURATED_CODE_WALKTHROUGHS } from './plain-code-curated';

export type { PlainCodeStep, PlainCodeWalkthrough };

export interface ResolvedPlainCode {
  walkthrough: PlainCodeWalkthrough;
  source: 'curated' | 'auto';
}

const NON_CODE_LANGS = new Set(['text', 'ascii', 'diagram', 'plain', 'txt', 'art', 'console', 'output']);

const KNOWN_CODE_LANGS = new Set([
  'c',
  'cpp',
  'c++',
  'cs',
  'csharp',
  'glsl',
  'wgsl',
  'hlsl',
  'js',
  'javascript',
  'ts',
  'typescript',
  'py',
  'python',
  'gdscript',
  'rust',
  'rs',
  'pseudo',
  'sh',
  'bash',
  'sql',
  'json',
]);

const BOX_DRAWING_RE = /[┌┐└┘├┤┬┴┼─│═║╔╗╚╝╠╣╦╩╬▲▼◄►]/;
const ASCII_TABLE_SEP_RE = /^\s*[-+=]{3,}(?:\s*[|+]\s*[-+=]{3,})+\s*$/m;
const ASCII_BOX_LINE_RE = /^\s*[+|][-=]{3,}[+|]\s*$/;
const CODE_STATEMENT_RE =
  /(?:\b(?:if|else|elif|for|while|return|function|fn|def|struct|class|const|let|var|void|float|int|vec[234]|mat[34]|uniform|assert|on|every)\b|[=]{1,3}|[+\-*/]=|\b[A-Za-z_]\w*\s*\([^)]*\))/;
const BENCHMARK_LINE_RE =
  /^[\w\s/+(),-]+:\s+.*?\b\d+(?:\.\d+)?\s*(?:ns|us|µs|ms|s|Hz|px|KB|MB|GB|fps|blocks|allocations)\b/i;
const MATH_ONLY_RE = /[²³⁴√ₐₑₓₙ]/;

/** Deterministic UTF-8 FNV-1a 32-bit hex digest prefixed with normalized language. */
export function hashCodeSnippet(code: string, rawLang = ''): string {
  const lang = rawLang.trim().toLowerCase();
  const normalized = code.replace(/\r\n/g, '\n').replace(/^\n+|\n+$/g, '');
  const bytes = new TextEncoder().encode(normalized);
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `${lang}:${h.toString(16).padStart(8, '0')}`;
}

/**
 * Returns true for diagrams, ASCII/Unicode art, pipe tables, benchmark logs,
 * plain-text outlines, and pure math derivations that should stay excluded from
 * the code-to-plain-language toggle.
 */
export function isDiagramOrNonCode(code: string, rawLang = ''): boolean {
  const lang = rawLang.trim().toLowerCase();
  if (NON_CODE_LANGS.has(lang)) return true;

  const trimmed = code.replace(/\r\n/g, '\n').replace(/^\n+|\n+$/g, '');
  if (!trimmed) return true;

  // Explicit programming languages are always treated as code unless they are pure box-drawing art.
  const lines = trimmed.split('\n').filter((line) => line.trim().length > 0);
  if (KNOWN_CODE_LANGS.has(lang)) {
    const boxLines = lines.filter((line) => BOX_DRAWING_RE.test(line)).length;
    return boxLines >= Math.max(2, Math.ceil(lines.length * 0.5));
  }

  // Unlabeled fenced blocks: filter out diagrams, ASCII tables, benchmarks, outlines, and math derivations.
  if (BOX_DRAWING_RE.test(trimmed)) return true;
  if (ASCII_TABLE_SEP_RE.test(trimmed)) return true;
  if (lines.filter((line) => ASCII_BOX_LINE_RE.test(line)).length >= 2) return true;

  // Numbered or labeled plain-English design outlines with no programming assignments/calls.
  const allProseLabels =
    lines.length >= 2 &&
    lines.every(
      (line) =>
        (/^\s*(?:\d+\.\s*)?[A-Za-z][A-Za-z0-9 /()-]{1,28}:\s*.+$/.test(line) || /^\s*[^=();{}]+->[^=();{}]+$/.test(line)) &&
        !/[=;{}]/.test(line) &&
        !/\b[A-Za-z_]\w*\s*\([^)]*\)/.test(line),
    );
  if (allProseLabels) return true;

  // Benchmark / timing output blocks (e.g. "malloc+free: 370.8 ns per allocation").
  const benchmarkLines = lines.filter((line) => BENCHMARK_LINE_RE.test(line.trim())).length;
  if (benchmarkLines >= 2 && benchmarkLines >= Math.ceil(lines.length * 0.5)) return true;

  // Compact tabular trace / key-value blocks with no code expressions (e.g. "alive: 1 0 1 1 ...").
  const traceLines = lines.filter((line) => /^\s*[a-zA-Z_][\w\s-]{0,18}:\s+[\d\s.]+(?:\s{2,}.*)?$/.test(line)).length;
  if (traceLines >= 2 && traceLines === lines.length) return true;

  // Pure algebraic derivation blocks with Unicode math symbols and no function calls or control flow.
  if (
    MATH_ONLY_RE.test(trimmed) &&
    !/\b(?:if|else|for|while|return|function|fn|def|struct|class|const|let|var)\b/.test(trimmed) &&
    !/[A-Za-z_]\w*\s*\(/.test(trimmed)
  ) {
    return true;
  }

  // Fallback: if no line looks like code/pseudocode at all, treat as text reference/diagram.
  const codeLines = lines.filter((line) => {
    const clean = stripInlineComment(line).trim();
    return clean.length > 0 && CODE_STATEMENT_RE.test(clean);
  }).length;
  return codeLines === 0;
}

const SCAFFOLD_BY_CODE = new Map<string, PlainCodeWalkthrough>();
for (const scaffold of Object.values(buildScaffolds)) {
  if (scaffold.plain) {
    const key = scaffold.code.replace(/\r\n/g, '\n').replace(/^\n+|\n+$/g, '');
    SCAFFOLD_BY_CODE.set(key, scaffold.plain);
  }
}

export function getPlainCodeExplanation(code: string, rawLang = ''): ResolvedPlainCode {
  const normalized = code.replace(/\r\n/g, '\n').replace(/^\n+|\n+$/g, '');

  const scaffoldMatch = SCAFFOLD_BY_CODE.get(normalized);
  if (scaffoldMatch) {
    return { walkthrough: scaffoldMatch, source: 'curated' };
  }

  const curated = CURATED_CODE_WALKTHROUGHS[hashCodeSnippet(normalized, rawLang)];
  if (curated) {
    return { walkthrough: curated, source: 'curated' };
  }

  return {
    walkthrough: explainCodeAutomatically(normalized, rawLang),
    source: 'auto',
  };
}

// --- Automatic plain-language code analyzer for pseudocode & additional examples ---

interface SplitLine {
  code: string;
  comment: string;
  indent: number;
}

function stripInlineComment(line: string): string {
  return splitComment(line).code;
}

function splitComment(line: string): SplitLine {
  const indent = line.match(/^\s*/)?.[0].length ?? 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\\' && (inSingle || inDouble)) {
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      continue;
    }
    if (!inSingle && !inDouble) {
      if (ch === '/' && line[i + 1] === '/') {
        return { code: line.slice(0, i).trim(), comment: line.slice(i + 2).trim(), indent };
      }
      if (ch === '#' && !/^#\s*(?:include|define|version|pragma|if|ifdef|ifndef|endif|extension)\b/.test(line.slice(i))) {
        return { code: line.slice(0, i).trim(), comment: line.slice(i + 1).trim(), indent };
      }
    }
  }
  return { code: line.trim(), comment: '', indent };
}

function humanizeIdent(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return '';
  if (cleaned === 'dt') return 'the frame step (`dt`)';
  if (cleaned === 'uv') return 'texture coordinates (`uv`)';
  return `\`${cleaned}\``;
}

function cleanCommentText(comment: string): string {
  return comment
    .replace(/^[-=*#\s]+/, '')
    .replace(/[-=*#\s]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function capitalize(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function ensurePeriod(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function describeExpression(expr: string): string {
  const e = expr.trim().replace(/;$/, '');
  if (!e) return '';

  const lerpMatch = e.match(/^(?:lerp|mix)\s*\(([^,]+),([^,]+),(.+)\)$/);
  if (lerpMatch) {
    return `blends from \`${lerpMatch[1].trim()}\` to \`${lerpMatch[2].trim()}\` by \`${lerpMatch[3].trim()}\``;
  }

  const clampMatch = e.match(/^clamp\s*\(([^,]+),([^,]+),(.+)\)$/);
  if (clampMatch) {
    return `clamps \`${clampMatch[1].trim()}\` between \`${clampMatch[2].trim()}\` and \`${clampMatch[3].trim()}\``;
  }

  const satMatch = e.match(/^saturate\s*\((.+)\)$/);
  if (satMatch) {
    return `clamps \`${satMatch[1].trim()}\` into \`0..1\``;
  }

  const minMatch = e.match(/^(?:Math\.)?min\s*\(([^,]+),(.+)\)$/);
  if (minMatch) {
    return `the smaller of \`${minMatch[1].trim()}\` and \`${minMatch[2].trim()}\``;
  }

  const maxMatch = e.match(/^(?:Math\.)?max\s*\(([^,]+),(.+)\)$/);
  if (maxMatch) {
    return `the larger of \`${maxMatch[1].trim()}\` and \`${maxMatch[2].trim()}\``;
  }

  return `\`${e}\``;
}

function describeStatement(codeLine: string, comment: string): string {
  const stmt = codeLine.trim().replace(/;$/, '').replace(/\{$/, '').trim();
  const note = cleanCommentText(comment);
  const suffix = note ? ` (${note})` : '';

  if (!stmt || stmt === '}' || stmt === '};' || stmt === 'else' || stmt === 'else:') {
    return '';
  }

  // Event / cadence headers
  const onMatch = stmt.match(/^on\s+([A-Za-z_][\w.]*)\s*\(([^)]*)\):?$/);
  if (onMatch) {
    const args = onMatch[2].trim();
    return `When \`${onMatch[1]}\` triggers${args ? ` with \`${args}\`` : ''}${suffix}`;
  }

  const everyMatch = stmt.match(/^every\s+([^:]+):?$/i);
  if (everyMatch) {
    return `Runs every ${everyMatch[1].trim()}${suffix}`;
  }

  // Function definitions
  const fnMatch = stmt.match(
    /^(?:(?:static|inline|async|export|public|private|const)\s+)*(?:(?:def|fn|function|void|bool|int|uint|float|double|float[234]|vec[234]f?|mat[34]|auto|string|var)\s+)([A-Za-z_]\w*)\s*\(([^)]*)\)/,
  );
  if (fnMatch && !/^(?:if|for|while|switch|catch)$/.test(fnMatch[1])) {
    const params = fnMatch[2].trim();
    return `Defines \`${fnMatch[1]}\`${params ? ` taking \`${params}\`` : ''}${suffix}`;
  }

  // Loops
  const forMatch = stmt.match(/^for\s*(?:\((.+)\)|(.+?)):?$/);
  if (forMatch) {
    const header = (forMatch[1] || forMatch[2] || '').trim();
    return `Repeats across \`${header}\`${suffix}`;
  }

  const whileMatch = stmt.match(/^while\s*(?:\((.+)\)|(.+?)):?$/);
  if (whileMatch) {
    const cond = (whileMatch[1] || whileMatch[2] || '').trim();
    return `Loops while \`${cond}\`${suffix}`;
  }

  // Conditionals
  const ifMatch = stmt.match(/^(?:else\s+if|elif|if)\s*(?:\((.+)\)|(.+?))(?::\s*(.+)|:\s*$|$)/);
  if (ifMatch) {
    const cond = (ifMatch[1] || ifMatch[2] || '').trim();
    const inlineBody = ifMatch[3]?.trim();
    if (inlineBody) {
      return `If \`${cond}\`, ${describeInlineAction(inlineBody)}${suffix}`;
    }
    return `Checks whether \`${cond}\`${suffix}`;
  }

  // Return
  const retMatch = stmt.match(/^return\b\s*(.*)$/);
  if (retMatch) {
    return retMatch[1] ? `Returns ${describeExpression(retMatch[1])}${suffix}` : `Exits early${suffix}`;
  }

  // Assert
  const assertMatch = stmt.match(/^assert\s+(.+)$/);
  if (assertMatch) {
    return `Verifies that \`${assertMatch[1].trim()}\`${suffix}`;
  }

  // Struct / class / enum
  const typeMatch = stmt.match(/^(?:struct|class|enum|interface|type)\s+([A-Za-z_]\w*)/);
  if (typeMatch) {
    return `Defines the \`${typeMatch[1]}\` data layout${suffix}`;
  }

  // Compound assignments
  const compoundMatch = stmt.match(/^([A-Za-z_][\w.[\]>-]*)\s*(\+=|-=|\*=|\/=)\s*(.+)$/);
  if (compoundMatch) {
    const [, lhs, op, rhs] = compoundMatch;
    const verb =
      op === '+='
        ? 'adds'
        : op === '-='
          ? 'subtracts'
          : op === '*='
            ? 'scales'
            : 'divides';
    if (op === '+=' || op === '-=') {
      return `${capitalize(verb)} ${describeExpression(rhs)} ${op === '+=' ? 'into' : 'from'} ${humanizeIdent(lhs)}${suffix}`;
    }
    return `${capitalize(verb)} ${humanizeIdent(lhs)} by ${describeExpression(rhs)}${suffix}`;
  }

  // Plain assignments (including typed declarations like `float d = ...`)
  const assignMatch = stmt.match(
    /^(?:(?:const|let|var|auto|float[234]?|vec[234]f?|int|uint|bool|double|size_t|string)\s+)?([A-Za-z_][\w.[\]>,\s-]*?)\s*=\s*(.+)$/,
  );
  if (assignMatch && !assignMatch[1].includes('(') && !assignMatch[2].startsWith('=')) {
    const lhs = assignMatch[1].trim();
    const rhs = assignMatch[2].trim();
    const desc = describeExpression(rhs);
    if (desc.startsWith('blends') || desc.startsWith('clamps')) {
      return `Sets \`${lhs}\` so it ${desc}${suffix}`;
    }
    return `Computes \`${lhs}\` as ${desc}${suffix}`;
  }

  // Plain function / method call
  const callMatch = stmt.match(/^([A-Za-z_][\w.->]*)\s*\((.*)\)$/);
  if (callMatch) {
    const fn = callMatch[1];
    const args = callMatch[2].trim();
    return `Calls \`${fn}\`${args ? ` with \`${args}\`` : ''}${suffix}`;
  }

  // Fallback for semicolon-separated multi-statement lines
  if (stmt.includes(';')) {
    const parts = stmt
      .split(';')
      .map((p) => p.trim())
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => describeStatement(p, ''));
    if (parts.length > 0) return `${parts.join(', then ')}${suffix}`;
  }

  return `Evaluates \`${stmt}\`${suffix}`;
}

function describeInlineAction(body: string): string {
  const first = body.split(';')[0].trim();
  const text = describeStatement(first, '');
  return text ? text.charAt(0).toLowerCase() + text.slice(1) : `runs \`${first}\``;
}

interface CodeChunk {
  heading: string;
  lines: SplitLine[];
}

function splitIntoChunks(lines: SplitLine[]): CodeChunk[] {
  const chunks: CodeChunk[] = [];
  let current: CodeChunk = { heading: '', lines: [] };

  const flush = () => {
    if (current.lines.length > 0) {
      chunks.push(current);
      current = { heading: '', lines: [] };
    }
  };

  for (const line of lines) {
    const isBlank = !line.code && !line.comment;
    const isCommentOnly = !line.code && Boolean(line.comment);

    if (isBlank) {
      flush();
      continue;
    }

    if (isCommentOnly) {
      if (current.lines.length > 0) flush();
      const cleaned = cleanCommentText(line.comment);
      if (cleaned) {
        current.heading = current.heading ? `${current.heading} — ${cleaned}` : cleaned;
      }
      continue;
    }

    // Start a new chunk on top-level function / event / control blocks when current chunk already has content
    if (
      line.indent === 0 &&
      current.lines.length >= 3 &&
      /^(?:def|fn|function|void|float|int|vec|on\s+|every\s+|for\s+|while\s+|if\s+|class\s+|struct\s+)/.test(line.code)
    ) {
      flush();
    }

    current.lines.push(line);
  }
  flush();

  // Merge overly tiny adjacent chunks if we ended up with too many
  if (chunks.length > 6) {
    const merged: CodeChunk[] = [];
    for (const chunk of chunks) {
      const prev = merged[merged.length - 1];
      if (prev && !chunk.heading && prev.lines.length + chunk.lines.length <= 5) {
        prev.lines.push(...chunk.lines);
      } else {
        merged.push(chunk);
      }
    }
    return merged.slice(0, 6);
  }

  return chunks;
}

function deriveChunkLead(chunk: CodeChunk, index: number): string {
  if (chunk.heading) {
    return `${capitalize(chunk.heading).replace(/:$/, '')}:`;
  }
  const first = chunk.lines[0]?.code ?? '';
  const fnMatch = first.match(
    /^(?:(?:static|inline|async|export|public|private|const)\s+)*(?:(?:def|fn|function|void|bool|int|uint|float[234]?|vec[234]f?|mat[34]|auto)\s+)([A-Za-z_]\w*)\s*\(/,
  );
  if (fnMatch && !/^(?:if|for|while|switch)$/.test(fnMatch[1])) {
    return `Runs \`${fnMatch[1]}\`:`;
  }
  const onMatch = first.match(/^on\s+([A-Za-z_][\w.]*)/);
  if (onMatch) return `When \`${onMatch[1]}\` happens:`;
  const everyMatch = first.match(/^every\s+([^:]+)/i);
  if (everyMatch) return `Every ${everyMatch[1].trim()}:`;
  if (/^(?:for|while)\b/.test(first)) return 'Iterates through the work:';
  if (/^if\b/.test(first)) return 'Branches on the condition:';
  if (/^(?:struct|class|enum)\b/.test(first)) return 'Defines the data structure:';
  return index === 0 ? 'Sets up the inputs and values:' : 'Updates the next stage:';
}

function buildAutoSummary(chunks: CodeChunk[], langLabel: string): string {
  const firstHeading = chunks[0]?.heading;
  const symbols = new Set<string>();
  let hasLoop = false;
  let hasBranch = false;
  let hasReturn = false;

  for (const chunk of chunks) {
    for (const line of chunk.lines) {
      if (/\b(?:for|while)\b/.test(line.code)) hasLoop = true;
      if (/\bif\b/.test(line.code)) hasBranch = true;
      if (/\breturn\b/.test(line.code)) hasReturn = true;

      const fn = line.code.match(
        /^(?:(?:def|fn|function|void|bool|int|uint|float[234]?|vec[234]f?|mat[34]|on)\s+)([A-Za-z_]\w*)/,
      );
      if (fn && !/^(?:if|for|while|return)$/.test(fn[1])) symbols.add(fn[1]);

      const lhs = line.code.match(/^(?:(?:const|let|var)\s+)?([A-Za-z_]\w*)\s*=/);
      if (lhs && lhs[1].length > 1) symbols.add(lhs[1]);
    }
  }

  const keyNames = [...symbols].slice(0, 4).map((name) => `\`${name}\``);

  if (firstHeading && firstHeading.length >= 16) {
    const tail = keyNames.length > 0 ? ` Key pieces: ${keyNames.join(', ')}.` : '';
    return `${ensurePeriod(capitalize(firstHeading))}${tail}`;
  }

  const actions: string[] = [];
  if (keyNames.length > 0) actions.push(`computes ${keyNames.join(', ')}`);
  if (hasLoop) actions.push('iterates across each step or element');
  if (hasBranch) actions.push('branches on runtime conditions');
  if (hasReturn) actions.push('returns the resulting value');

  const prefix = langLabel && langLabel !== 'Code' ? `This ${langLabel} example` : 'This example';
  if (actions.length === 0) {
    return `${prefix} walks through the core rule step by step.`;
  }
  return `${prefix} ${actions.join(', ')}.`;
}

export function explainCodeAutomatically(code: string, rawLang = ''): PlainCodeWalkthrough {
  const rawLines = code.replace(/\r\n/g, '\n').split('\n');
  const parsed = rawLines.map(splitComment);
  const chunks = splitIntoChunks(parsed);

  const langLabelMap: Record<string, string> = {
    js: 'JavaScript',
    ts: 'TypeScript',
    cpp: 'C++',
    c: 'C',
    glsl: 'GLSL',
    wgsl: 'WGSL',
    hlsl: 'HLSL',
    py: 'Python',
    python: 'Python',
    cs: 'C#',
  };
  const langLabel = langLabelMap[rawLang.trim().toLowerCase()] ?? 'Code';

  const steps: PlainCodeStep[] = [];
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const descriptions: string[] = [];
    for (const line of chunk.lines) {
      const desc = describeStatement(line.code, line.comment);
      if (desc) descriptions.push(desc);
      if (descriptions.length >= 4) break;
    }
    if (descriptions.length === 0) continue;

    const remaining = chunk.lines.length - descriptions.length;
    const detailText =
      descriptions.map(ensurePeriod).join(' ') +
      (remaining > 2 ? ` Continues through ${remaining} additional lines in this block.` : '');

    steps.push({
      lead: deriveChunkLead(chunk, i),
      detail: detailText,
    });
  }

  if (steps.length === 0) {
    steps.push({
      lead: 'Core rule:',
      detail: 'Applies the values and conditions shown in the snippet above.',
    });
  }

  return {
    summary: buildAutoSummary(chunks, langLabel),
    steps,
  };
}
