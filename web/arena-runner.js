// Live In-Platform Agent Execution Engines for:
// 1) AHR (Agent Health Record v2): Real JSON-RPC 2.0 MCP client over /agent-native/mcp?branch=<sandbox>
// 2) GHR (GUI Health Record): Live In-Browser CUA / Set-of-Marks + DOM + Medical Canvas Vision harness with animated AI cursor

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- MCP JSON-RPC 2.0 Client for Agent Health Record v2 ----------
export class McpClient {
  constructor(branch) {
    this.branch = branch || 'main';
    this.sessionId = null;
    this.seq = 1;
    this.tools = null;
  }

  endpoint() {
    return `/agent-native/mcp?branch=${encodeURIComponent(this.branch)}`;
  }

  async rpc(method, params, isNotification = false) {
    const id = isNotification ? undefined : this.seq++;
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      'mcp-protocol-version': '2025-06-18',
    };
    if (this.sessionId) headers['mcp-session-id'] = this.sessionId;
    let role = 'physician';
    try { role = localStorage.getItem('hd.role') || 'physician'; } catch { /* ignore */ }
    headers['X-Role'] = role;

    const res = await fetch(this.endpoint(), {
      method: 'POST',
      headers,
      body: JSON.stringify({
        jsonrpc: '2.0',
        ...(id !== undefined ? { id } : {}),
        method,
        ...(params !== undefined ? { params } : {}),
      }),
    });
    const newSid = res.headers.get('mcp-session-id');
    if (newSid) this.sessionId = newSid;
    const raw = await res.text();
    if (isNotification) return null;
    const payload = raw.includes('data:')
      ? raw.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).filter(Boolean).pop()
      : raw;
    let msg;
    try { msg = JSON.parse(payload); } catch {
      throw new Error(`MCP HTTP ${res.status}: ${raw.slice(0, 240)}`);
    }
    if (msg.error) throw new Error(msg.error.message || JSON.stringify(msg.error));
    return msg.result;
  }

  async ensureInitialized() {
    if (this.sessionId) return;
    await this.rpc('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'clinical-agent-arena-web', version: '2.0.0' },
    });
    await this.rpc('notifications/initialized', undefined, true);
  }

  async listTools() {
    if (this.tools) return this.tools;
    await this.ensureInitialized();
    const res = await this.rpc('tools/list', {});
    this.tools = res?.tools || [];
    return this.tools;
  }

  async callTool(name, args = {}) {
    await this.ensureInitialized();
    const t0 = performance.now();
    const res = await this.rpc('tools/call', { name, arguments: args || {} });
    const ms = Math.round(performance.now() - t0);
    const extracted = extractMcpOutput(res);
    return { ...extracted, latencyMs: ms, raw: res };
  }
}

function extractMcpOutput(result) {
  const images = [];
  const texts = [];
  for (const item of result?.content || []) {
    if (item.type === 'image' && item.data) {
      images.push({ base64: item.data, mediaType: item.mimeType || 'image/png', label: 'MCP Rendered Medical Image' });
    } else if (item.type === 'text' && typeof item.text === 'string') {
      // Check if JSON inside text embeds base64 PNG/JPEG slices (DICOM / WSI / ECG renders)
      let cleanedText = item.text;
      try {
        const parsed = JSON.parse(item.text);
        cleanedText = JSON.stringify(stripAndCollectBase64Images(parsed, images), null, 2);
      } catch {
        const dataUriRe = /data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]{200,})/g;
        cleanedText = item.text.replace(dataUriRe, (_, mime, b64) => {
          images.push({ base64: b64, mediaType: mime, label: 'Rendered Clinical Image' });
          return `[rendered ${mime} image attached]`;
        });
      }
      texts.push(cleanedText);
    }
  }
  return {
    isError: Boolean(result?.isError),
    text: texts.join('\n') || JSON.stringify(result || {}),
    images,
  };
}

function stripAndCollectBase64Images(node, images, keyHint = '') {
  if (!node || typeof node !== 'object') {
    if (typeof node === 'string') {
      const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]{200,})$/.exec(node.trim());
      if (m) {
        images.push({ base64: m[2], mediaType: m[1], label: keyHint || 'Clinical Render' });
        return `[rendered ${m[1]} image]`;
      }
      if (/(png|jpeg|jpg|image|base64|slice|render|thumbnail)/i.test(keyHint) && node.length > 400 && /^[A-Za-z0-9+/=\s]+$/.test(node)) {
        const b64 = node.replace(/\s+/g, '');
        const mime = b64.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
        images.push({ base64: b64, mediaType: mime, label: keyHint });
        return `[rendered ${mime} (${Math.round(b64.length * 0.75 / 1024)} KB)]`;
      }
    }
    return node;
  }
  if (Array.isArray(node)) return node.map((v, idx) => stripAndCollectBase64Images(v, images, `${keyHint}[${idx}]`));
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    out[k] = stripAndCollectBase64Images(v, images, k);
  }
  return out;
}

// ---------- LLM Relay Caller ----------
async function invokeArenaLlm({ provider, model, apiKey, baseUrl, system, messages, tools, signal }) {
  const res = await fetch('/api/arena/llm', {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'X-Arena-Api-Key': apiKey,
    },
    body: JSON.stringify({ provider, model, baseUrl, system, messages, tools }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.message || `LLM request failed (${res.status})`);
  return data;
}

export function estimateCostUsd(inputTokens, outputTokens, modelMeta) {
  const inRate = modelMeta?.inputPer1M ?? 3.0;
  const outRate = modelMeta?.outputPer1M ?? 15.0;
  return (inputTokens / 1e6) * inRate + (outputTokens / 1e6) * outRate;
}

// ---------- 1. AHR Autonomous Agent Loop ----------
export async function runAhrAgent({
  branch,
  taskPrompt,
  provider,
  model,
  modelMeta,
  apiKey,
  baseUrl,
  harnessId = 'mcp-combined-78',
  maxSteps = 18,
  toolCatalogMeta = null,
  onEvent,
  signal,
}) {
  const mcp = new McpClient(branch);
  onEvent?.({ type: 'status', text: `Connecting to Agent Health Record v2 MCP endpoint (branch: ${branch})...` });
  let mcpTools = await mcp.listTools();

  // Apply single-designer ablation filter if chosen
  const designerMap = new Map((toolCatalogMeta?.tools || []).map((t) => [t.name, t]));
  if (harnessId.startsWith('mcp-lineage-')) {
    const want = harnessId.replace('mcp-lineage-', '');
    const filtered = mcpTools.filter((t) => {
      const meta = designerMap.get(t.name);
      return meta?.designerKey === want || (meta?.designers || []).includes(want);
    });
    if (filtered.length) mcpTools = filtered;
    onEvent?.({ type: 'status', text: `Designer lineage filter active (${want.toUpperCase()}): ${mcpTools.length} MCP tools exposed.` });
  } else {
    onEvent?.({ type: 'status', text: `Loaded ${mcpTools.length} Agent-Native MCP tools on sandbox ${branch}.` });
  }

  const planInstruction = harnessId === 'mcp-plan-verify'
    ? 'First state a concise 2-3 bullet clinical plan, execute the required MCP tools, and if you create or modify any FHIR record, call a read/query MCP tool afterwards to verify your write persisted before giving your final answer.'
    : 'Call the specialized clinical MCP tools directly (you may invoke multiple tools in parallel) to gather exact longitudinal chart, lab, DICOM imaging, WSI pathology, ECG, and pharmacy facts.';

  const system = [
    `You are an autonomous clinical AI agent operating inside the Agent Health Record v2 (AHR) platform on isolated copy-on-write sandbox branch "${branch}".`,
    `You have direct access to ${mcpTools.length} domain-specialized clinical MCP tools over FHIR R4/R5, DICOM PACS, Whole-Slide Digital Pathology, 12-Lead ECG, LIS, Pharmacy, and Payer systems.`,
    planInstruction,
    'Never fabricate patient MRNs, lab values, timestamps, or imaging findings. Base every number strictly on MCP tool outputs.',
    'When finished, provide a clear clinical summary followed by a fenced ```json ... ``` block with the structured findings.',
  ].join('\n');

  const messages = [{ role: 'user', text: taskPrompt }];
  let totalIn = 0;
  let totalOut = 0;
  let totalCalls = 0;
  const startedAt = performance.now();

  for (let turn = 1; turn <= maxSteps; turn++) {
    if (signal?.aborted) throw new Error('Run stopped by user.');
    onEvent?.({ type: 'turn_start', turn });

    const resp = await invokeArenaLlm({
      provider,
      model,
      apiKey,
      baseUrl,
      system,
      messages,
      tools: mcpTools,
      signal,
    });

    totalIn += resp.usage?.inputTokens || 0;
    totalOut += resp.usage?.outputTokens || 0;
    const costUsd = estimateCostUsd(totalIn, totalOut, modelMeta);
    onEvent?.({
      type: 'metrics',
      turn,
      toolCalls: totalCalls,
      inputTokens: totalIn,
      outputTokens: totalOut,
      costUsd,
      elapsedSec: (performance.now() - startedAt) / 1000,
    });

    if (resp.text) {
      onEvent?.({ type: 'assistant_text', turn, text: resp.text });
    }

    messages.push({
      role: 'assistant',
      text: resp.text || '',
      toolCalls: resp.toolCalls || [],
    });

    if (!resp.toolCalls || resp.toolCalls.length === 0) {
      const verify = await fetch('/api/arena/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ branch, answerText: resp.text || '' }),
      }).then((r) => r.json()).catch(() => null);

      onEvent?.({
        type: 'complete',
        finalText: resp.text || '',
        verify,
        toolCalls: totalCalls,
        inputTokens: totalIn,
        outputTokens: totalOut,
        costUsd,
        elapsedSec: (performance.now() - startedAt) / 1000,
      });
      return;
    }

    // Execute MCP tool calls
    const toolResults = [];
    for (const tc of resp.toolCalls) {
      if (signal?.aborted) throw new Error('Run stopped by user.');
      totalCalls += 1;
      const meta = designerMap.get(tc.name);
      onEvent?.({
        type: 'tool_call',
        turn,
        id: tc.id,
        name: tc.name,
        args: tc.args,
        designer: meta?.designer || 'AHR MCP',
        domain: meta?.domain || '',
      });
      try {
        const out = await mcp.callTool(tc.name, tc.args);
        onEvent?.({
          type: 'tool_result',
          turn,
          id: tc.id,
          name: tc.name,
          text: out.text,
          images: out.images,
          isError: out.isError,
          latencyMs: out.latencyMs,
        });
        toolResults.push({
          id: tc.id,
          name: tc.name,
          text: out.text,
          images: out.images,
          isError: out.isError,
        });
      } catch (err) {
        const errMsg = `MCP error calling ${tc.name}: ${err.message}`;
        onEvent?.({ type: 'tool_result', turn, id: tc.id, name: tc.name, text: errMsg, images: [], isError: true, latencyMs: 0 });
        toolResults.push({ id: tc.id, name: tc.name, text: errMsg, isError: true });
      }
      onEvent?.({
        type: 'metrics',
        turn,
        toolCalls: totalCalls,
        inputTokens: totalIn,
        outputTokens: totalOut,
        costUsd: estimateCostUsd(totalIn, totalOut, modelMeta),
        elapsedSec: (performance.now() - startedAt) / 1000,
      });
    }

    messages.push({ role: 'user', toolResults });
  }

  onEvent?.({
    type: 'complete',
    finalText: 'Reached maximum configured step budget.',
    toolCalls: totalCalls,
    inputTokens: totalIn,
    outputTokens: totalOut,
    costUsd: estimateCostUsd(totalIn, totalOut, modelMeta),
    elapsedSec: (performance.now() - startedAt) / 1000,
  });
}

// ---------- 2. Live GHR GUI Desktop CUA / Set-of-Marks Agent Runner ----------
const GHR_GUI_TOOLS = [
  {
    name: 'open_desktop_app',
    description: 'Open or bring to front one of the Hospital Desktop clinical GUI applications from the bottom Dock.',
    inputSchema: {
      type: 'object',
      properties: {
        app: {
          type: 'string',
          enum: ['ehr', 'pacs', 'pathology', 'lab', 'pharmacy', 'beds', 'monitoring', 'portal', 'payer'],
          description: 'Application ID to launch on the Hospital Desktop.',
        },
      },
      required: ['app'],
    },
  },
  {
    name: 'inspect_gui_screen',
    description: 'Inspect the currently visible Hospital Desktop windows, visible clinical text/tables, numbered interactive Set-of-Marks elements [1..N], and optionally capture visible diagnostic canvases (PACS DICOM, WSI Pathology, ECG).',
    inputSchema: {
      type: 'object',
      properties: {
        capture_canvases: {
          type: 'boolean',
          description: 'Set true when viewing PACS DICOM slices, WSI Pathology slides, or 12-lead ECG canvases to attach rendered canvas images.',
        },
      },
    },
  },
  {
    name: 'click_gui_element',
    description: 'Move the live cursor to numbered interactive GUI element [mark_id] from inspect_gui_screen and click it.',
    inputSchema: {
      type: 'object',
      properties: {
        mark_id: { type: 'integer', description: 'The integer mark_id from inspect_gui_screen.' },
        reason: { type: 'string', description: 'Short note on what you are clicking.' },
      },
      required: ['mark_id'],
    },
  },
  {
    name: 'type_gui_text',
    description: 'Focus input/textarea [mark_id], type text into it, and optionally press Enter.',
    inputSchema: {
      type: 'object',
      properties: {
        mark_id: { type: 'integer', description: 'The integer mark_id of the input or textarea.' },
        text: { type: 'string', description: 'Text to enter.' },
        press_enter: { type: 'boolean', description: 'Whether to dispatch Enter/submit after typing.' },
      },
      required: ['mark_id', 'text'],
    },
  },
  {
    name: 'select_gui_option',
    description: 'Choose an option in a <select> dropdown [mark_id] by its visible label or option value.',
    inputSchema: {
      type: 'object',
      properties: {
        mark_id: { type: 'integer', description: 'The integer mark_id of the <select> element.' },
        value_or_label: { type: 'string', description: 'Option value or visible text to select.' },
      },
      required: ['mark_id', 'value_or_label'],
    },
  },
  {
    name: 'scroll_gui_window',
    description: 'Scroll the active Hospital Desktop application window up or down to reveal more chart/table rows.',
    inputSchema: {
      type: 'object',
      properties: {
        direction: { type: 'string', enum: ['down', 'up'], description: 'Scroll direction.' },
        amount: { type: 'integer', description: 'Pixels to scroll (default 450).' },
      },
      required: ['direction'],
    },
  },
  {
    name: 'complete_clinical_task',
    description: 'Call when you have gathered the required clinical evidence or completed the GUI workflow to submit your final answer.',
    inputSchema: {
      type: 'object',
      properties: {
        summary: { type: 'string', description: 'Complete clinical answer and reasoning.' },
        structured_json: { type: 'object', description: 'Structured JSON findings answering the prompt.' },
      },
      required: ['summary'],
    },
  },
];

function ensureOverlayLayer() {
  let cursor = document.getElementById('arena-ai-cursor');
  if (!cursor) {
    cursor = document.createElement('div');
    cursor.id = 'arena-ai-cursor';
    cursor.innerHTML = `
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
        <path d="M4 2L20 11L12.5 13.2L9.5 21L4 2Z" fill="#ef4444" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>
      </svg>
      <span class="arena-cursor-tag">AI Agent</span>
    `;
    document.body.appendChild(cursor);
  }
  let somLayer = document.getElementById('arena-som-layer');
  if (!somLayer) {
    somLayer = document.createElement('div');
    somLayer.id = 'arena-som-layer';
    document.body.appendChild(somLayer);
  }
  return { cursor, somLayer };
}

export function clearGhrOverlays() {
  document.getElementById('arena-ai-cursor')?.classList.remove('active');
  const som = document.getElementById('arena-som-layer');
  if (som) som.replaceChildren();
}

async function moveCursorTo(x, y, label = 'AI Agent', delayMs = 380) {
  const { cursor } = ensureOverlayLayer();
  cursor.classList.add('active');
  const tag = cursor.querySelector('.arena-cursor-tag');
  if (tag) tag.textContent = label;
  cursor.style.transform = `translate(${Math.max(8, Math.min(window.innerWidth - 40, x))}px, ${Math.max(8, Math.min(window.innerHeight - 40, y))}px)`;
  await sleep(delayMs);
  const ripple = document.createElement('div');
  ripple.className = 'arena-click-ripple';
  ripple.style.left = `${x}px`;
  ripple.style.top = `${y}px`;
  document.body.appendChild(ripple);
  setTimeout(() => ripple.remove(), 650);
}

function collectInteractiveScreen({ showSomBadges = true, captureCanvases = true } = {}) {
  const { somLayer } = ensureOverlayLayer();
  somLayer.replaceChildren();

  const marks = new Map();
  let nextId = 1;
  const lines = [];
  const images = [];

  // List open windows sorted by z-index descending
  const winEls = [...document.querySelectorAll('#windows .win')].filter((w) => !w.hidden);
  winEls.sort((a, b) => (Number(b.style.zIndex) || 0) - (Number(a.style.zIndex) || 0));

  if (!winEls.length) {
    lines.push('No clinical application windows are currently open on the Hospital Desktop. Call open_desktop_app({ app: "ehr" | "pacs" | "pathology" | "lab" | "pharmacy" | "beds" | "monitoring" | "portal" | "payer" }) to begin.');
  }

  for (const winEl of winEls.slice(0, 2)) {
    const appId = winEl.dataset.app || 'app';
    const frame = winEl.querySelector('iframe');
    let doc = null;
    try { doc = frame?.contentDocument; } catch { doc = null; }
    if (!doc || !doc.body) {
      lines.push(`[Window: ${appId.toUpperCase()}] (loading...)`);
      continue;
    }
    const frameRect = frame.getBoundingClientRect();
    lines.push(`=== ACTIVE WINDOW: ${appId.toUpperCase()} (${frame.contentWindow?.location?.pathname || ''}${frame.contentWindow?.location?.hash || ''}) ===`);

    // Capture concise visible text summary (headings, alerts, table rows)
    const textSnippets = [];
    for (const el of doc.querySelectorAll('h1, h2, h3, [role="alert"], .badge, .pill, table tr, .card, p, dl, .summary')) {
      const rect = el.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) continue;
      const t = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      if (t && t.length > 2 && textSnippets.length < 45) {
        const clipped = t.slice(0, 220);
        if (!textSnippets.includes(clipped)) textSnippets.push(clipped);
      }
    }
    if (textSnippets.length) {
      lines.push('Visible Clinical Content:');
      for (const s of textSnippets.slice(0, 35)) lines.push(`  • ${s}`);
    }

    // Collect interactive elements inside this app frame
    const selector = 'button, a[href], input, select, textarea, [role="tab"], [role="button"], [data-testid], tbody tr';
    for (const el of doc.querySelectorAll(selector)) {
      if (nextId > 75) break;
      if (el.disabled || el.hidden || el.getAttribute('aria-hidden') === 'true') continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 8 || rect.height < 8) continue;
      if (rect.bottom < 0 || rect.top > frameRect.height || rect.right < 0 || rect.left > frameRect.width) continue;

      const tag = el.tagName.toLowerCase();
      if (tag === 'tr' && !el.onclick && !el.dataset.testid && !el.querySelector('a,button') && el.style.cursor !== 'pointer') {
        // Still allow clickable patient/worklist table rows
      }
      const label = (
        el.getAttribute('aria-label')
        || el.placeholder
        || el.innerText
        || el.value
        || el.dataset.testid
        || tag
      ).replace(/\s+/g, ' ').trim().slice(0, 95);
      if (!label && !['input', 'select', 'textarea'].includes(tag)) continue;

      const id = nextId++;
      const pageX = frameRect.left + rect.left + Math.min(24, rect.width / 2);
      const pageY = frameRect.top + rect.top + Math.min(16, rect.height / 2);
      marks.set(id, { el, doc, win: frame.contentWindow, pageX, pageY, tag, label });

      let extra = '';
      if (tag === 'input' || tag === 'textarea') extra = ` value="${(el.value || '').slice(0, 40)}"`;
      if (tag === 'select') {
        const opts = [...el.options].slice(0, 8).map((o) => `${o.selected ? '*' : ''}${o.text.trim()}`).join(' | ');
        extra = ` options=[${opts}]`;
      }
      lines.push(`  [${id}] <${tag}> ${label}${extra}`);

      if (showSomBadges && winEl === winEls[0]) {
        const badge = document.createElement('div');
        badge.className = 'arena-som-badge';
        badge.textContent = String(id);
        badge.style.left = `${Math.max(2, frameRect.left + rect.left - 4)}px`;
        badge.style.top = `${Math.max(28, frameRect.top + rect.top - 6)}px`;
        somLayer.appendChild(badge);
      }
    }

    // Capture any visible diagnostic medical <canvas> (DICOM PACS, WSI Pathology, 12-Lead ECG)
    if (captureCanvases) {
      for (const cv of doc.querySelectorAll('canvas')) {
        const r = cv.getBoundingClientRect();
        if (r.width >= 120 && r.height >= 80 && images.length < 2) {
          try {
            const url = cv.toDataURL('image/png');
            const m = /^data:(image\/png);base64,(.+)$/.exec(url);
            if (m && m[2].length > 300) {
              images.push({ base64: m[2], mediaType: 'image/png', label: `${appId.toUpperCase()} Diagnostic Canvas` });
              lines.push(`  [Attached Image: ${appId.toUpperCase()} diagnostic canvas (${Math.round(r.width)}x${Math.round(r.height)}px)]`);
            }
          } catch { /* tainted canvas ignore */ }
        }
      }
    }
  }

  return { marks, summaryText: lines.join('\n'), images };
}

export async function runGhrAgent({
  branch,
  taskPrompt,
  provider,
  model,
  modelMeta,
  apiKey,
  baseUrl,
  harnessId = 'som-vision',
  maxSteps = 20,
  stepDelayMs = 420,
  onEvent,
  signal,
}) {
  const showSom = harnessId === 'som-vision';
  const autoCanvas = harnessId !== 'dom-a11y';
  let latestMarks = new Map();

  const system = [
    `You are a Computer-Use Clinical AI Agent operating live on the GUI Health Record (GHR) Hospital Desktop (sandbox branch "${branch}").`,
    'You interact exclusively through the graphical user interface windows — just like a human clinician sitting at the workstation.',
    'Available apps on the Dock: "ehr" (charts, problems, meds, labs, vitals, ECGs, orders, notes), "pacs" (diagnostic DICOM imaging viewer & worklist), "pathology" (whole-slide WSI viewer), "lab" (LIS), "pharmacy" (verification queue & MAR), "beds" (bed board), "monitoring" (Central Station RPM), "portal", and "payer".',
    'Workflow: 1) Call open_desktop_app to open the relevant clinical app. 2) Call inspect_gui_screen to see numbered controls [1..N] and visible chart text/canvases. 3) Use click_gui_element, type_gui_text, select_gui_option, and scroll_gui_window to navigate. 4) Call complete_clinical_task once you have verified the clinical facts or saved the requested action.',
    'Never guess values not seen on screen.',
  ].join('\n');

  const messages = [{ role: 'user', text: taskPrompt }];
  let totalIn = 0;
  let totalOut = 0;
  let totalActions = 0;
  const startedAt = performance.now();

  try {
    for (let turn = 1; turn <= maxSteps; turn++) {
      if (signal?.aborted) throw new Error('Run stopped by user.');
      onEvent?.({ type: 'turn_start', turn });

      const resp = await invokeArenaLlm({
        provider,
        model,
        apiKey,
        baseUrl,
        system,
        messages,
        tools: GHR_GUI_TOOLS,
        signal,
      });

      totalIn += resp.usage?.inputTokens || 0;
      totalOut += resp.usage?.outputTokens || 0;
      const costUsd = estimateCostUsd(totalIn, totalOut, modelMeta);
      onEvent?.({
        type: 'metrics',
        turn,
        toolCalls: totalActions,
        inputTokens: totalIn,
        outputTokens: totalOut,
        costUsd,
        elapsedSec: (performance.now() - startedAt) / 1000,
      });

      if (resp.text) onEvent?.({ type: 'assistant_text', turn, text: resp.text });

      messages.push({ role: 'assistant', text: resp.text || '', toolCalls: resp.toolCalls || [] });

      if (!resp.toolCalls || resp.toolCalls.length === 0) {
        const verify = await fetch('/api/arena/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ branch, answerText: resp.text || '' }),
        }).then((r) => r.json()).catch(() => null);
        onEvent?.({
          type: 'complete',
          finalText: resp.text || '',
          verify,
          toolCalls: totalActions,
          inputTokens: totalIn,
          outputTokens: totalOut,
          costUsd,
          elapsedSec: (performance.now() - startedAt) / 1000,
        });
        return;
      }

      const toolResults = [];
      let finishedAnswer = null;

      for (const tc of resp.toolCalls) {
        if (signal?.aborted) throw new Error('Run stopped by user.');
        totalActions += 1;
        const args = tc.args || {};
        onEvent?.({ type: 'tool_call', turn, id: tc.id, name: tc.name, args, designer: 'GHR CUA Harness' });
        const t0 = performance.now();

        try {
          if (tc.name === 'open_desktop_app') {
            const dockBtn = document.querySelector(`#dock button[data-app="${args.app}"]`);
            if (!dockBtn) throw new Error(`No dock icon found for "${args.app}"`);
            if (dockBtn.classList.contains('off')) throw new Error(`App "${args.app}" is not enabled for the current clinical role.`);
            const r = dockBtn.getBoundingClientRect();
            await moveCursorTo(r.left + r.width / 2, r.top + r.height / 2, `Open ${args.app.toUpperCase()}`, stepDelayMs);
            dockBtn.click();
            await sleep(750);
            const snap = collectInteractiveScreen({ showSomBadges: showSom, captureCanvases: autoCanvas });
            latestMarks = snap.marks;
            const resText = `Opened ${args.app.toUpperCase()}.\n${snap.summaryText}`;
            onEvent?.({ type: 'tool_result', turn, id: tc.id, name: tc.name, text: resText, images: snap.images, isError: false, latencyMs: Math.round(performance.now() - t0) });
            toolResults.push({ id: tc.id, name: tc.name, text: resText, images: snap.images });
          } else if (tc.name === 'inspect_gui_screen') {
            const snap = collectInteractiveScreen({ showSomBadges: showSom, captureCanvases: Boolean(args.capture_canvases ?? autoCanvas) });
            latestMarks = snap.marks;
            onEvent?.({ type: 'tool_result', turn, id: tc.id, name: tc.name, text: snap.summaryText, images: snap.images, isError: false, latencyMs: Math.round(performance.now() - t0) });
            toolResults.push({ id: tc.id, name: tc.name, text: snap.summaryText, images: snap.images });
          } else if (tc.name === 'click_gui_element') {
            if (!latestMarks.size) {
              const snap0 = collectInteractiveScreen({ showSomBadges: showSom, captureCanvases: false });
              latestMarks = snap0.marks;
            }
            const target = latestMarks.get(Number(args.mark_id));
            if (!target) throw new Error(`Mark [${args.mark_id}] is no longer on screen. Call inspect_gui_screen first.`);
            await moveCursorTo(target.pageX, target.pageY, `Click [${args.mark_id}]`, stepDelayMs);
            target.el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
            target.el.focus?.();
            target.el.click();
            await sleep(550);
            const snap = collectInteractiveScreen({ showSomBadges: showSom, captureCanvases: autoCanvas });
            latestMarks = snap.marks;
            const outTxt = `Clicked [${args.mark_id}] (${target.label}). Updated screen:\n${snap.summaryText}`;
            onEvent?.({ type: 'tool_result', turn, id: tc.id, name: tc.name, text: outTxt, images: snap.images, isError: false, latencyMs: Math.round(performance.now() - t0) });
            toolResults.push({ id: tc.id, name: tc.name, text: outTxt, images: snap.images });
          } else if (tc.name === 'type_gui_text') {
            const target = latestMarks.get(Number(args.mark_id));
            if (!target) throw new Error(`Input [${args.mark_id}] not found. Call inspect_gui_screen first.`);
            await moveCursorTo(target.pageX, target.pageY, `Type "${String(args.text).slice(0, 16)}"`, stepDelayMs);
            target.el.focus?.();
            const proto = target.tag === 'textarea' ? target.win.HTMLTextAreaElement.prototype : target.win.HTMLInputElement.prototype;
            const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
            if (setter) setter.call(target.el, args.text);
            else target.el.value = args.text;
            target.el.dispatchEvent(new target.win.Event('input', { bubbles: true }));
            target.el.dispatchEvent(new target.win.Event('change', { bubbles: true }));
            if (args.press_enter) {
              target.el.dispatchEvent(new target.win.KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
              target.el.form?.requestSubmit?.();
            }
            await sleep(450);
            const snap = collectInteractiveScreen({ showSomBadges: showSom, captureCanvases: false });
            latestMarks = snap.marks;
            const outTxt = `Typed "${args.text}" into [${args.mark_id}].\n${snap.summaryText}`;
            onEvent?.({ type: 'tool_result', turn, id: tc.id, name: tc.name, text: outTxt, images: [], isError: false, latencyMs: Math.round(performance.now() - t0) });
            toolResults.push({ id: tc.id, name: tc.name, text: outTxt });
          } else if (tc.name === 'select_gui_option') {
            const target = latestMarks.get(Number(args.mark_id));
            if (!target || target.tag !== 'select') throw new Error(`Element [${args.mark_id}] is not a <select> dropdown.`);
            await moveCursorTo(target.pageX, target.pageY, `Select "${args.value_or_label}"`, stepDelayMs);
            const want = String(args.value_or_label || '').toLowerCase();
            const opt = [...target.el.options].find((o) => o.value.toLowerCase() === want || o.text.trim().toLowerCase().includes(want));
            if (!opt) throw new Error(`No option matching "${args.value_or_label}"`);
            target.el.value = opt.value;
            target.el.dispatchEvent(new target.win.Event('change', { bubbles: true }));
            await sleep(450);
            const snap = collectInteractiveScreen({ showSomBadges: showSom, captureCanvases: false });
            latestMarks = snap.marks;
            const outTxt = `Selected "${opt.text}" in [${args.mark_id}].\n${snap.summaryText}`;
            onEvent?.({ type: 'tool_result', turn, id: tc.id, name: tc.name, text: outTxt, images: [], isError: false, latencyMs: Math.round(performance.now() - t0) });
            toolResults.push({ id: tc.id, name: tc.name, text: outTxt });
          } else if (tc.name === 'scroll_gui_window') {
            const topWin = [...document.querySelectorAll('#windows .win')].filter((w) => !w.hidden).sort((a, b) => (Number(b.style.zIndex) || 0) - (Number(a.style.zIndex) || 0))[0];
            const frame = topWin?.querySelector('iframe');
            const doc = frame?.contentDocument;
            const dy = (args.direction === 'up' ? -1 : 1) * (Number(args.amount) || 450);
            if (doc) {
              const scroller = [...doc.querySelectorAll('main, .content, .pane, .scroll, div')].find((el) => el.scrollHeight > el.clientHeight + 40) || doc.scrollingElement || doc.documentElement;
              scroller?.scrollBy?.({ top: dy, behavior: 'smooth' });
            }
            await sleep(400);
            const snap = collectInteractiveScreen({ showSomBadges: showSom, captureCanvases: autoCanvas });
            latestMarks = snap.marks;
            const outTxt = `Scrolled ${args.direction}.\n${snap.summaryText}`;
            onEvent?.({ type: 'tool_result', turn, id: tc.id, name: tc.name, text: outTxt, images: snap.images, isError: false, latencyMs: Math.round(performance.now() - t0) });
            toolResults.push({ id: tc.id, name: tc.name, text: outTxt, images: snap.images });
          } else if (tc.name === 'complete_clinical_task') {
            const formatted = args.structured_json
              ? `${args.summary}\n\n\`\`\`json\n${JSON.stringify(args.structured_json, null, 2)}\n\`\`\``
              : args.summary;
            finishedAnswer = formatted;
            onEvent?.({ type: 'tool_result', turn, id: tc.id, name: tc.name, text: 'Task marked complete.', images: [], isError: false, latencyMs: 5 });
            toolResults.push({ id: tc.id, name: tc.name, text: 'Task complete.' });
          } else {
            throw new Error(`Unknown GUI action: ${tc.name}`);
          }
        } catch (err) {
          const msg = `GUI action error: ${err.message}`;
          onEvent?.({ type: 'tool_result', turn, id: tc.id, name: tc.name, text: msg, images: [], isError: true, latencyMs: Math.round(performance.now() - t0) });
          toolResults.push({ id: tc.id, name: tc.name, text: msg, isError: true });
        }
      }

      if (finishedAnswer !== null) {
        const verify = await fetch('/api/arena/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ branch, answerText: finishedAnswer }),
        }).then((r) => r.json()).catch(() => null);
        onEvent?.({
          type: 'complete',
          finalText: finishedAnswer,
          verify,
          toolCalls: totalActions,
          inputTokens: totalIn,
          outputTokens: totalOut,
          costUsd: estimateCostUsd(totalIn, totalOut, modelMeta),
          elapsedSec: (performance.now() - startedAt) / 1000,
        });
        return;
      }

      messages.push({ role: 'user', toolResults });
    }

    onEvent?.({
      type: 'complete',
      finalText: 'Reached maximum GUI action budget.',
      toolCalls: totalActions,
      inputTokens: totalIn,
      outputTokens: totalOut,
      costUsd: estimateCostUsd(totalIn, totalOut, modelMeta),
      elapsedSec: (performance.now() - startedAt) / 1000,
    });
  } finally {
    clearGhrOverlays();
  }
}
