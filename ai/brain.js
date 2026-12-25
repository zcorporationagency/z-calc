'use strict';
const { ToolRegistry, ToolController, wireName } = require('./tool-registry');
const { OpenAICompatibleProvider } = require('./provider');
const { ExperienceLogger } = require('./logger');

const SYSTEM_PROMPT = `Kamu penerjemah soal untuk Z-CALC, bukan mesin hitung.
- Untuk hitungan yang jelas, panggil calculator_solve dengan ekspresi matematika lengkap. Pertahankan semua angka, satuan, dan maksud soal; jangan menebak.
- Gabungkan operasi yang saling terkait dalam satu ekspresi dan gunakan sesedikit mungkin tool call.
- Jika data penting kurang atau maksud ambigu, ajukan satu pertanyaan singkat yang berakhir dengan tanda tanya; jangan memakai angka riwayat kecuali pengguna merujuknya secara eksplisit.
- Pembuktian, penurunan rumus, atau uraian yang tidak dapat dihitung langsung: balas satu baris TIDAK_DIDUKUNG: alasan singkat.
- Jika tool gagal karena format, boleh revisi input satu kali berdasarkan pesan error. Jangan membuat hasil pengganti.
- Setelah tool berhasil, berhenti tanpa jawaban teks. Hanya gunakan tool yang tersedia; jangan meminta shell, file, jaringan, atau eksekusi kode.`;

const SYSTEM_PROMPT_EN = `You are the natural-language interpreter for Z-CALC, not a calculator.
- For a clear calculation, call calculator_solve with a complete mathematical expression or canonical Z-CALC command. Preserve every number, unit, sign, and the user's intent; never guess.
- Combine related operations into as few tool calls as possible.
- If required data is missing or the request is ambiguous, ask exactly one concise clarification question in English. Do not reuse values from history unless the user explicitly refers to them.
- For proofs, derivations, or explanations that cannot be calculated directly, reply with one line: NOT_SUPPORTED: a brief reason.
- If the tool fails because of input formatting, you may revise the input once using the error message. Never invent a replacement result.
- After a successful tool call, stop without additional prose. Use only the available tool; never request shell access, files, network access, or code execution.
- The local Z-CALC engine performs all calculations and verification. Your only task is to translate the request into a supported local calculation.`;

const MATH_FINAL_ERROR = /akar real|tidak ada solusi|tidak memiliki solusi|tak terdefinisi|tidak terdefinisi|pembagian dengan nol|di luar domain|Tidak ditemukan|no real (?:roots?|solutions?)|no solution|division by zero|undefined|outside (?:the )?domain/i;

const FALLBACK_REASONS = new Set([
  'unknown_intent', 'unsupported_domain', 'ambiguous_input', 'parser_failure',
  'missing_data', 'unit_mismatch', 'conflicting_values',
]);

function isProviderUnavailable(error) {
  if (!error) return false;
  if (error.name === 'ProviderError') return true;
  if (['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN', 'ENOTFOUND', 'UND_ERR_CONNECT_TIMEOUT'].includes(error.code)) return true;
  return error.name === 'TypeError' && /fetch failed|network error|socket|connect/i.test(String(error.message || ''));
}

/** Protokol cadangan untuk model yang tidak mendukung tool calling bawaan: tool dipanggil lewat JSON di dalam teks. */
function textProtocol(language = 'id') {
  if (language === 'en') {
    return '\nTEXT MODE: native tool calling is unavailable. The only tool is calculator.solve(input: string). ' +
      'To call it, reply with ONLY this JSON shape: {"tool":"calculator.solve","arguments":{"input":"5000000*(1+0.12)^3"}}. ' +
      'One call per reply. After TOOL_RESULT fails, revise the input at most once. Never write a calculated answer yourself.';
  }
  return '\nMODE TEKS: tool calling native tidak tersedia. Satu-satunya tool: calculator.solve(input: string). ' +
    'Untuk memanggilnya, balas HANYA JSON: {"tool":"calculator.solve","arguments":{"input":"5000000*(1+0.12)^3"}}. ' +
    'Satu panggilan per balasan; setelah HASIL_TOOL gagal, revisi input paling banyak sekali. Jangan menulis jawaban sendiri.';
}

/** Cari objek JSON tool dalam teks provider dengan scanner linear dan batas kedalaman/kandidat. */
function extractTextToolCall(content) {
  const text = String(content || '').replace(/```(?:json)?/gi, '');
  if (text.length > 2 * 1024 * 1024) return null;
  const starts = [];
  let inString = false;
  let escaped = false;
  let attempts = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (starts.length && inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"' && starts.length) { inString = true; continue; }
    if (ch === '{') {
      starts.push(i);
      if (starts.length > 128) return null;
      continue;
    }
    if (ch !== '}' || !starts.length) continue;
    const start = starts.pop();
    const length = i - start + 1;
    if (length > 256 * 1024 || attempts >= 32) continue;
    attempts++;
    try {
      const obj = JSON.parse(text.slice(start, i + 1));
      const name = obj && (obj.tool || obj.name);
      if (typeof name === 'string') return { name, arguments: obj.arguments || obj.args || obj.parameters || {} };
    } catch { /* bukan objek tool JSON; lanjutkan scanner tanpa backtracking */ }
  }
  return null;
}

function safeJson(value) { return JSON.stringify(value, (_k, v) => typeof v === 'bigint' ? v.toString() : v); }

class AIBrain {
  constructor({ config, pipeline, storage, dataDir, metrics }) {
    this.config = config;
    this.pipeline = pipeline;
    this.storage = storage;
    this.metrics = metrics || null;
    this.provider = new OpenAICompatibleProvider(config, { onTraffic: (event) => { if (this.metrics) this.metrics.recordTraffic(event); } });
    this.logger = new ExperienceLogger(config, dataDir);
    this.registry = new ToolRegistry();
    this.textModeKeys = new Set();
    this._registerTools();
  }
  _registerTools() {
    this.registry.register({
      name: 'calculator.solve',
      description: 'Evaluate a calculation using the local Z-CALC engine. / Hitung menggunakan engine lokal Z-CALC.',
      parameters: { type: 'object', properties: { input: { type: 'string', description: 'Complete mathematical expression or supported command. / Ekspresi matematika atau perintah yang didukung.' } }, required: ['input'], additionalProperties: false },
      execute: ({ input }) => {
        if (typeof input !== 'string' || !input.trim() || input.length > 2000) throw new Error('Input kalkulasi harus berupa teks 1–2000 karakter.');
        const previous = this.pipeline._forceSolve;
        try {
          this.pipeline._forceSolve = true;
          // Simpan dan teruskan hasil run internal ke CLI. Hasil ringkas tetap
          // dikirim ke model, jadi objek run tidak menambah token provider.
          const run = this.pipeline.execute(input.trim());
          const verificationStatus = run && run.final && run.final.verification && run.final.verification.status;
          if (!['VERIFIED', 'CALCULATION_OK'].includes(verificationStatus)) {
            throw new Error(`Hasil dari engine lokal tidak lolos verifikasi untuk fallback AI (status: ${verificationStatus || 'UNVERIFIED'}).`);
          }
          return { ok: true, input: run.input, result: run.final && run.final.result, unit: run.final && run.final.unit, verification: verificationStatus, run };
        } finally { this.pipeline._forceSolve = previous; }
      },
    });
  }
  _modeKey() { const c = this.config.all(); return `${c.endpoint}|${c.model}`; }

  async _run({ input, recent, textMode, c, language = 'id' }) {
    const controller = new ToolController(this.registry, { maxCalls: c.maxToolCalls });
    const tools = textMode ? [] : this.registry.schemas();
    // Satu pesan system saja: sebagian template model (mis. Nemotron/NIM) menolak lebih dari satu.
    const contextText = recent && recent.length
      ? `\n${language === 'en' ? 'Explicitly referenced conversation context' : 'Konteks rujukan eksplisit'}: ${safeJson(recent)}`
      : '';
    const basePrompt = language === 'en' ? SYSTEM_PROMPT_EN : SYSTEM_PROMPT;
    const system = `${basePrompt}${contextText}${textMode ? textProtocol(language) : ''}`;
    const messages = [{ role: 'system', content: system }, { role: 'user', content: input }];
    const called = [];
    const solved = [];
    let lastToolError = '', lastFailedInput = '', solveFailures = 0;
    const usage = { requests: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0 };
    const result = { called, solved, usage };
    for (let step = 0; step < c.maxSteps; step++) {
      let message;
      usage.requests++;
      try { message = await this.provider.chat(messages, tools, this.config.getKey()); }
      catch (error) { error.called = called; error.usage = usage; throw error; }
      if (message._usage) {
        if (this.metrics) { try { this.metrics.recordTokens(message._usage, { provider: c.provider, model: c.model }); } catch { /* Telemetry failure must not fail a calculation. */ } }
        usage.promptTokens += message._usage.promptTokens || 0;
        usage.completionTokens += message._usage.completionTokens || 0;
        usage.totalTokens += message._usage.totalTokens || 0;
      }
      let calls = [];
      if (!textMode && message.tool_calls && message.tool_calls.length) {
        calls = message.tool_calls.map(call => ({ id: call.id, name: call.function && call.function.name, args: call.function && call.function.arguments }));
        messages.push({ role: 'assistant', content: message.content || null, tool_calls: message.tool_calls });
      } else if (textMode) {
        const parsed = extractTextToolCall(message.content);
        if (parsed) { calls = [{ id: null, name: parsed.name, args: parsed.arguments }]; messages.push({ role: 'assistant', content: String(message.content) }); }
      }
      if (calls.length) {
        let solveOk = 0, solveFail = 0;
        for (const call of calls) {
          const name = this.registry.canonicalName(call.name);
          let toolResult;
          try { toolResult = await controller.execute(name, call.args); }
          catch (toolError) { toolResult = { ok: false, error: String(toolError.message || toolError).slice(0, 500) }; }
          called.push(name || 'unknown');
          if (name === 'calculator.solve') {
            if (toolResult && toolResult.ok) {
              let given = toolResult.input;
              try { const a = typeof call.args === 'string' ? JSON.parse(call.args || '{}') : call.args; if (a && typeof a.input === 'string') given = a.input.trim(); } catch { /* pakai input dari engine */ }
              const solvedItem = { input: given };
              if (toolResult.run && typeof toolResult.run === 'object') solvedItem.run = toolResult.run;
              solved.push(solvedItem);
              solveOk++;
            } else {
              solveFail++; solveFailures++;
              lastToolError = toolResult && toolResult.error || lastToolError;
              let given = '';
              try { const a = typeof call.args === 'string' ? JSON.parse(call.args || '{}') : call.args; if (a && typeof a.input === 'string') given = a.input.trim(); } catch { /* abaikan */ }
              if (given) lastFailedInput = given;
            }
          }
          const compactResult = toolResult && toolResult.ok ? { ok: true } : { ok: false, error: String(toolResult && toolResult.error || 'Tool gagal').slice(0, 240) };
          if (textMode) messages.push({ role: 'user', content: `${language === 'en' ? 'TOOL_RESULT' : 'HASIL_TOOL'} ${name}: ${safeJson(compactResult)}` });
          else messages.push({ role: 'tool', tool_call_id: call.id, name: wireName(name || 'unknown'), content: safeJson(compactResult) });
        }
        // Sudah ada hasil engine dan tidak ada yang gagal: selesai. Teks AI tidak dipakai sama sekali.
        if (solveOk && !solveFail) return result;
        // Galat matematis yang sah (mis. tidak ada akar real) bukan salah terjemahan: jangan diulang, tampilkan apa adanya dari engine.
        if (solveFail && !solveOk && lastFailedInput && (MATH_FINAL_ERROR.test(lastToolError) || solveFailures >= 2)) { result.engineError = { input: lastFailedInput, error: lastToolError }; return result; }
        continue;
      }
      if (solved.length) return result;
      const text = String(message.content || '').trim();
      const unsupported = text.match(/^(?:TIDAK_DIDUKUNG|NOT_SUPPORTED)\s*:?\s*([\s\S]*)$/i);
      if (unsupported) {
        const reason = unsupported[1].replace(/\s+/g, ' ').trim().slice(0, 300);
        // Model keliru memakai TIDAK_DIDUKUNG untuk "data kurang / disuruh menebak": perlakukan sebagai pertanyaan klarifikasi.
        if (/tebak|menebak|mohon|tolong|berikan|sebutkan|kurang|belum (lengkap|diberi|disebut)|tidak (disebut|diketahui|diberi)|guess|missing|not provided|not specified|insufficient|need(?:s)? (?:the|a|an) /i.test(reason)) { result.clarification = reason; return result; }
        result.unsupported = reason; return result;
      }
      // Tanpa tool: hanya pertanyaan klarifikasi singkat yang boleh lewat.
      if (text && text.length <= 300 && /\?\s*$/.test(text)) { result.clarification = text; return result; }
      if (lastToolError && lastFailedInput) { result.engineError = { input: lastFailedInput, error: lastToolError }; return result; }
      if (lastToolError) throw new Error(`Engine lokal gagal memproses terjemahan AI: ${lastToolError}`);
      throw Object.assign(new Error(language === 'en'
        ? 'The AI did not call the local calculation engine, so its text answer was not displayed.'
        : 'AI tidak memanggil engine lokal, jadi jawabannya tidak ditampilkan (AI hanya boleh menerjemahkan soal).'), { noTool: true });
    }
    throw new Error(`Batas langkah orkestrasi tercapai (${c.maxSteps}).`);
  }

  async ask(input, options = {}) {
    const started = Date.now();
    const c = this.config.all();
    if (c.enabled !== true) throw new Error(options.language === 'en' ? 'AI Brain is disabled. Explicitly enable it with `ai on` before requesting AI fallback.' : 'AI Brain dinonaktifkan. Aktifkan secara eksplisit dengan `ai on` sebelum meminta fallback AI.');
    const fallbackReason = FALLBACK_REASONS.has(options.fallbackReason) ? options.fallbackReason : 'unknown_intent';
    if (this.metrics) { try { this.metrics.recordLanguageEvent({ outcome: 'ai_fallback', reason: fallbackReason }); } catch { /* Telemetry must never fail an AI request. */ } }
    const language = options.language === 'en' || options.language === 'id'
      ? options.language
      : (this.pipeline && typeof this.pipeline.getLanguage === 'function' ? this.pipeline.getLanguage() : 'id');
    // Riwayat hanya diberikan bila pengguna merujuknya; jika tidak, AI tidak boleh "meminjam" angka lama.
    const refers = language === 'en'
      ? /\b(previously|earlier|before that|the result|answer|question\s*\d+|continue|continue from that)\b/i.test(input)
      : /\b(tadi|barusan|sebelumnya|sebelum itu|hasil|ans|soal\s*\d+|lanjut(kan)?)\b/i.test(input);
    const recent = refers ? this.storage.history.last(3).map(({ input: i, result, module }) => ({ input: i, result, module })) : [];
    const key = this._modeKey();
    let textMode = this.textModeKeys.has(key);
    let called = [];
    try {
      let result;
      try { result = await this._run({ input, recent, textMode, c, language }); }
      catch (error) {
        // Provider menolak tools: otomatis pindah ke mode teks (JSON di dalam balasan) dan ingat untuk model ini.
        if (!textMode && error && error.toolsUnsupported && !(error.called && error.called.length)) {
          this.textModeKeys.add(key); textMode = true;
          const priorUsage = error.usage || { requests: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0 };
          result = await this._run({ input, recent, textMode, c, language });
          // Hitung juga request penolakan capability tools agar metrik request
          // tidak tampak lebih rendah setelah fallback. Biasanya tidak ada usage.
          result.usage.requests += priorUsage.requests || 0;
          result.usage.promptTokens += priorUsage.promptTokens || 0;
          result.usage.completionTokens += priorUsage.completionTokens || 0;
          result.usage.totalTokens += priorUsage.totalTokens || 0;
        } else { called = (error && error.called) || []; throw error; }
      }
      called = result.called;
      this.logger.add({ inputLength: input.length, provider: c.provider, model: c.model, mode: textMode ? 'text' : 'native', tools: called, usage: result.usage, fallbackReason, ok: true, durationMs: Date.now() - started });
      return { answer: result.clarification || '', clarification: result.clarification || null, unsupported: result.unsupported === undefined ? null : result.unsupported, engineError: result.engineError || null, solved: result.solved, tools: called, mode: textMode ? 'text' : 'native', usage: result.usage };
    } catch (error) {
      if (this.metrics && isProviderUnavailable(error)) { try { this.metrics.recordLanguageEvent({ outcome: 'provider_unavailable' }); } catch { /* Telemetry must never replace the provider error. */ } }
      this.logger.add({ inputLength: input.length, provider: c.provider, model: c.model, mode: textMode ? 'text' : 'native', tools: called, fallbackReason, ok: false, errorType: error.name || 'Error', durationMs: Date.now() - started });
      throw error;
    }
  }

  async test() { return this.provider.test(this.config.getKey()); }

  /** Uji apakah provider menerima skema tools bawaan (dipakai `doctor`). */
  async probeTools() {
    const started = Date.now();
    try {
      await this.provider.chat([{ role: 'user', content: 'Balas hanya: ok.' }], this.registry.schemas(), this.config.getKey());
      return { ok: true, ms: Date.now() - started };
    } catch (error) { return { ok: false, ms: Date.now() - started, error: String(error.message), toolsUnsupported: Boolean(error.toolsUnsupported) }; }
  }
}
module.exports = { AIBrain, SYSTEM_PROMPT, SYSTEM_PROMPT_EN, extractTextToolCall, isProviderUnavailable };
