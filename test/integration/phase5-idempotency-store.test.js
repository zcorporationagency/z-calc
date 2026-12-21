'use strict';

const assert = require('node:assert/strict');
const { createZCalc } = require('../..');
const {
  createAdapterBridge,
  createMemoryIdempotencyStore,
  createWebAdapter,
} = require('../../layer7/adapters');

function webMessage(messageId, text = '2+2') {
  return {
    tenantId: 'phase5-tenant',
    userId: 'user-1',
    conversationId: 'conversation-1',
    messageId,
    text,
  };
}

module.exports = async () => {
  const store = createMemoryIdempotencyStore();
  const realCalc = createZCalc();
  let executions = 0;
  const calc = {
    execute(input, options) {
      executions += 1;
      return realCalc.execute(input, options);
    },
    clearSession: (sessionId) => realCalc.clearSession(sessionId),
    setLanguage: (...args) => realCalc.setLanguage(...args),
    setAngleMode: (...args) => realCalc.setAngleMode(...args),
  };

  // Two bridges sharing an adopter store must share idempotency state.
  const sentA = [];
  const sentB = [];
  const adapterA = createWebAdapter({ sendReply: async (reply) => sentA.push(reply) });
  const adapterB = createWebAdapter({ sendReply: async (reply) => sentB.push(reply) });
  const bridgeA = createAdapterBridge({ calc, adapters: [adapterA], idempotencyStore: store });
  const bridgeB = createAdapterBridge({ calc, adapters: [adapterB], idempotencyStore: store });

  const first = await bridgeA.handle('web', webMessage('cross-process-1'));
  assert.equal(first.status, 'replied');
  assert.equal(first.result.result.value, 4);
  assert.equal(sentA.length, 1);
  assert.equal(executions, 1);

  const repeated = await bridgeB.handle('web', webMessage('cross-process-1'));
  assert.equal(repeated.status, 'duplicate');
  assert.equal(sentB.length, 0);
  assert.equal(executions, 1, 'a completed event must not execute in another bridge instance');

  // Failed delivery is replayed from the shared store by a different bridge.
  const retryMessage = webMessage('cross-process-retry', '6*7');
  const failingAdapter = createWebAdapter({ sendReply: async () => { throw new Error('transport unavailable'); } });
  const retryBridgeA = createAdapterBridge({ calc, adapters: [failingAdapter], idempotencyStore: store });
  const failed = await retryBridgeA.handle('web', retryMessage);
  assert.equal(failed.status, 'delivery_failed');
  assert.equal(executions, 2);

  const retryAdapter = createWebAdapter({ sendReply: async (reply) => sentB.push(reply) });
  const retryBridgeB = createAdapterBridge({ calc, adapters: [retryAdapter], idempotencyStore: store });
  const replayed = await retryBridgeB.handle('web', retryMessage);
  assert.equal(replayed.status, 'replayed');
  assert.equal(replayed.replayed, true);
  assert.equal(replayed.result, null, 'persisted records replay delivery without serializing engine result objects');
  assert.equal(sentB.length, 1);
  assert.equal(sentB[0].text, '42');
  assert.equal(executions, 2, 'delivery replay must not calculate twice');

  // Competing workers cannot claim the same pending delivery concurrently.
  const concurrentRetryMessage = webMessage('cross-process-concurrent-retry', '7*8');
  const failFirstDelivery = createAdapterBridge({
    calc,
    adapters: [createWebAdapter({ sendReply: async () => { throw new Error('first send fails'); } })],
    idempotencyStore: store,
  });
  assert.equal((await failFirstDelivery.handle('web', concurrentRetryMessage)).status, 'delivery_failed');
  const beforeReplay = executions;
  let releaseDelivery;
  const deliveryGate = new Promise((resolve) => { releaseDelivery = resolve; });
  let concurrentSends = 0;
  const delayedAdapterA = createWebAdapter({ sendReply: async () => { concurrentSends += 1; await deliveryGate; } });
  const delayedAdapterB = createWebAdapter({ sendReply: async () => { concurrentSends += 1; } });
  const replayBridgeA = createAdapterBridge({ calc, adapters: [delayedAdapterA], idempotencyStore: store });
  const replayBridgeB = createAdapterBridge({ calc, adapters: [delayedAdapterB], idempotencyStore: store });
  const replayA = replayBridgeA.handle('web', concurrentRetryMessage);
  const replayB = replayBridgeB.handle('web', concurrentRetryMessage);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(concurrentSends, 1, 'only one worker can claim and send a pending delivery');
  releaseDelivery();
  const concurrentReplays = await Promise.all([replayA, replayB]);
  assert.equal(concurrentSends, 1);
  assert.equal(executions, beforeReplay, 'replaying a failed delivery must not calculate twice');
  assert.ok(concurrentReplays.some((item) => item.status === 'replayed'));
  assert.ok(concurrentReplays.some((item) => item.status === 'duplicate_inflight'));

  // Shared-store claims reserve an event before calculation; simultaneous
  // duplicate events across bridge instances are not both executed.
  const concurrentA = createAdapterBridge({ calc, adapters: [createWebAdapter()], idempotencyStore: store });
  const concurrentB = createAdapterBridge({ calc, adapters: [createWebAdapter()], idempotencyStore: store });
  const beforeConcurrent = executions;
  const concurrent = await Promise.all([
    concurrentA.handle('web', webMessage('concurrent-1', '9*9')),
    concurrentB.handle('web', webMessage('concurrent-1', '9*9')),
  ]);
  assert.equal(executions, beforeConcurrent + 1);
  assert.equal(concurrent.filter((item) => item.status === 'processed' || item.status === 'replied').length, 1);
  assert.ok(concurrent.some((item) => ['duplicate', 'duplicate_inflight'].includes(item.status)));
  assert.ok(concurrent.every((item) => ['processed', 'replied', 'duplicate', 'duplicate_inflight'].includes(item.status)));

  // Store outages fail closed: calculations are not repeated without a claim.
  const failingStore = {
    claim() { throw new Error('store offline'); },
    get() { return null; },
    set() {},
    claimPending() { return false; },
  };
  const unavailableBridge = createAdapterBridge({
    calc,
    adapters: [createWebAdapter()],
    idempotencyStore: failingStore,
  });
  const beforeUnavailable = executions;
  const unavailable = await unavailableBridge.handle('web', webMessage('store-unavailable', '100+1'));
  assert.equal(unavailable.status, 'rejected');
  assert.equal(unavailable.reason, 'idempotency_store_unavailable');
  assert.equal(executions, beforeUnavailable);

  assert.throws(() => createAdapterBridge({ calc, idempotencyStore: {} }), /idempotencyStore\.claim/ );

  // A store record is treated as untrusted data; validation must reject
  // accessors without executing them and must not invoke the calculation.
  let storedGetterCalled = false;
  const unsafeStore = {
    claim: () => false,
    get: () => {
      const record = {
        expiresAt: Date.now() + 60000,
        message: { tenantId: 'phase5-tenant', userId: 'user-1', conversationId: 'conversation-1', messageId: 'unsafe-store', text: '1+1' },
        reply: '2',
        metadata: { platform: 'web', sessionId: 'wrong', messageId: 'unsafe-store', command: false, idempotencyKey: 'wrong' },
      };
      Object.defineProperty(record, 'status', { enumerable: true, get() { storedGetterCalled = true; return 'delivered'; } });
      return record;
    },
    set() {},
    claimPending: () => false,
  };
  const unsafeStoreBridge = createAdapterBridge({ calc, adapters: [createWebAdapter()], idempotencyStore: unsafeStore });
  const beforeUnsafeStore = executions;
  const unsafeStoreResult = await unsafeStoreBridge.handle('web', webMessage('unsafe-store', '1+1'));
  assert.equal(unsafeStoreResult.status, 'rejected');
  assert.equal(storedGetterCalled, false);
  assert.equal(executions, beforeUnsafeStore);

  assert.equal(store.size, 4);

  // Custom adapters receive a stable provider-scoped idempotency key so the
  // adopter can pass it to a provider's idempotency mechanism when available.
  let sendMetadata;
  const metadataBridge = createAdapterBridge({ calc, adapters: [{
    name: 'meta',
    normalize: () => ({ tenantId: 't', userId: 'u', conversationId: 'c', messageId: 'meta-1', text: '5+5' }),
    send: async (_message, _reply, metadata) => { sendMetadata = metadata; },
  }] });
  const metadataResult = await metadataBridge.handle('meta', {});
  assert.equal(metadataResult.status, 'replied');
  assert.match(sendMetadata.idempotencyKey, /^[a-f0-9]{64}$/);
  assert.equal(sendMetadata.messageId, 'meta-1');

  const boundedStore = createMemoryIdempotencyStore({ maxEntries: 1 });
  const boundedBridge = createAdapterBridge({ calc, adapters: [createWebAdapter()], idempotencyStore: boundedStore });
  const one = await boundedBridge.handle('web', webMessage('bounded-1', '1+1'));
  assert.equal(one.status, 'processed');
  const two = await boundedBridge.handle('web', webMessage('bounded-2', '2+2'));
  assert.equal(two.status, 'processed', 'old delivered records may be evicted at the configured store capacity');
  assert.equal(boundedStore.size, 1);
  assert.throws(() => createMemoryIdempotencyStore({ maxEntries: 0 }), /maxEntries/);
  realCalc.close();
};
