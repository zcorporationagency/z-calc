# Z-CALC 7.2.0 — Custom LLM Adapter SDK

## Tujuan

Custom LLM Adapter SDK memungkinkan developer menggunakan Z-CALC sebagai math/science solver engine bagi model milik sendiri: model private, fine-tuned, local, atau layanan dengan protokol internal. Adapter memberi satu kontrak tool yang netral; developer tetap mengintegrasikan API/model dan jaringan dari aplikasi host.

## Import

```js
const { createZCalc } = require('z-calc');
const {
  createCustomLlmAdapter,
  createUniversalLlmAdapter,
} = require('z-calc/layer7/integrations');
```

`createUniversalLlmAdapter` adalah alias dari `createCustomLlmAdapter`. Keduanya tersedia untuk CommonJS, ESM, dan TypeScript.

## Protocol labels

| `protocol` | Model/transport yang dapat dihubungkan | Yang harus disediakan aplikasi host |
|---|---|---|
| `rest` | Custom HTTP/REST API | HTTP client/fetch wrapper, auth, request/response mapping |
| `json-rpc` | JSON-RPC gateway/server | RPC client, request ID, method mapping, response mapping |
| `websocket` | Socket-based model server atau streaming gateway | WebSocket client, lifecycle/reconnect, message framing, response mapping |
| `local` | Local inference process/runtime | Runtime adapter/function yang memanggil model lokal |
| `custom` | Format/protokol privat apa pun | Callback dan normalizer buatan developer |

Nilai tersebut menandai kontrak integrasi; nilai itu **tidak** mengaktifkan koneksi jaringan atau local inference bawaan. Z-CALC tidak menambah ketergantungan SDK provider.

## Contoh API

```js
const { createZCalc } = require('z-calc');
const { createCustomLlmAdapter } = require('z-calc/layer7/integrations');

const calc = createZCalc({ language: 'auto', maxSessions: 500 });
const customModel = createCustomLlmAdapter({
  calc,
  protocol: 'rest',
  name: 'zcalc_calculate',
  normalizeRequest: ({ request, tools, toolChoice }) => ({
    input: request,
    availableTools: tools,
    toolChoice,
  }),
  normalizeResponse: (response) => (response.calls || []).map((call) => ({
    id: call.id,
    name: call.tool,
    args: call.parameters,
  })),
  send: async (payload) => myHostModelClient.generate(payload),
  formatToolResults: (results) => results.map((item) => ({
    tool_call_id: item.id,
    content: item.result.result.formatted,
    verification: item.result.verification,
  })),
});

const run = await customModel.run(
  { prompt: 'Solve 3x + 4 = 19 and show the solution.' },
  { sessionId: 'tenant-a:user-7:thread-10' },
);

// Aplikasi host feeds run.toolResults into the next model turn when appropriate.
console.log(run.toolResults);
calc.close();
```

`myHostModelClient.generate()` pada contoh adalah placeholder untuk SDK/client yang developer miliki. Tidak ada objek global atau provider SDK yang dibuat oleh package.

## Request/response contract

`normalizeRequest` menerima satu envelope:

```js
{
  protocol: 'rest',
  request: /* JSON-like request from host application */,
  tools: [{
    name: 'zcalc_calculate',
    description: '...',
    inputSchema: {
      type: 'object',
      properties: { input: { type: 'string', description: '...' } },
      required: ['input'],
      additionalProperties: false
    }
  }],
  toolChoice: 'auto'
}
```

`normalizeResponse` harus mengembalikan array tool call yang sudah dinormalisasi:

```js
[
  { id: 'call-1', name: 'zcalc_calculate', args: { input: 'sqrt(144)' } }
]
```

Argumen hanya menerima properti `input` berupa string. Field lain (termasuk `sessionId`) ditolak. Tool dengan nama yang tidak sama dengan `name` adapter tidak dieksekusi. `maxToolCalls` default 4, rentang 1–32.

## Manual transport mode

`send` tidak wajib. Developer dapat mengendalikan siklus transport sendiri:

```js
const payload = customModel.createRequest({ prompt: 'Calculate 21 * 2' });
const providerResponse = await mySocketOrRpcClient.send(payload);
const executed = customModel.executeResponse(providerResponse, {
  sessionId: 'trusted-host-session',
});
const toolResults = executed.results;
```

`run()` menjalankan langkah yang sama secara ringkas: `createRequest()` → callback `send()` → `executeResponse()` → `formatToolResults()`. `run()` tidak melakukan turn kedua secara otomatis. Host menentukan bagaimana `toolResults` dimasukkan kembali ke percakapan atau format tool-result milik model.

## Security boundaries

- `sessionId` hanya boleh berasal dari konteks host. Jangan menerima session identity dari prompt, output model, atau payload tool.
- Request dan response diperiksa sebagai data JSON sederhana; getter/setter, circular reference, class/prototype yang tidak didukung, dangerous prototype keys, dan struktur berlebihan ditolak sebelum normalizer berjalan.
- `normalizeResponse` adalah callback yang ditulis developer; implementasikan hanya untuk mengekstrak tool calls yang eksplisit/terstruktur. Jangan mengubah teks bebas model menjadi kode yang dieksekusi.
- Kredensial, autentikasi, otorisasi, TLS, jaringan, reconnect, retry, rate limit, dan logging sensitif tetap menjadi tanggung jawab host. Jangan menaruh API key ke dalam request yang akan dicatat atau dikembalikan ke model.
- Hasil hitung dan status verifikasi berasal dari Z-CALC; jangan menimpa hasil tersebut dengan estimasi model.

## What is and is not covered by automated tests

Uji lokal mencakup request/response normalization, JSON-RPC-style mock transport, protocol labels `local` dan `websocket`, format hasil, cap tool call, penolakan argumen/session ID model, accessor, serta ekspor CJS/ESM. Pengujian ini tidak membuktikan koneksi live ke endpoint REST, server WebSocket, private model deployment, atau runtime inference lokal tertentu.
