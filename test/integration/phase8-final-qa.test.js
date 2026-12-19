'use strict';

const assert = require('node:assert/strict');
const { createZCalc } = require('../..');
const { createAdapterBridge } = require('../../layer7/adapters');
const { createWebAdapter } = require('../../layer7/adapters');

module.exports = async () => {
  const calc = createZCalc({ language: 'en', maxSessions: 32 });
  const delivered = [];
  let flakyDeliveryAttempts = 0;
  const adapter = createWebAdapter({
    sendReply: async (reply) => {
      if (reply.messageId === 'event-increment' && flakyDeliveryAttempts++ === 0) {
        throw new Error('simulated transport outage');
      }
      delivered.push(reply);
    },
  });
  const bridge = createAdapterBridge({
    calc,
    adapters: [adapter],
    dedupTtlMs: 60_000,
    maxDedupEntries: 4,
  });

  // Complete platform-to-engine flow, then simulate a webhook retry after send failure.
  const init = await bridge.handle('web', {
    tenantId: 'qa-tenant', userId: 'user-1', conversationId: 'chat-1',
    messageId: 'event-init', text: 'counter = 0',
  });
  assert.equal(init.status, 'replied');
  const incrementPayload = {
    tenantId: 'qa-tenant', userId: 'user-1', conversationId: 'chat-1',
    messageId: 'event-increment', text: 'counter = counter + 1',
  };
  const firstAttempt = await bridge.handle('web', incrementPayload);
  assert.equal(firstAttempt.status, 'delivery_failed');
  const webhookRetry = await bridge.handle('web', incrementPayload);
  assert.equal(webhookRetry.status, 'replayed');
  assert.equal(webhookRetry.replayed, true);
  assert.equal(webhookRetry.result.result.value, 1);
  const read = await bridge.handle('web', {
    tenantId: 'qa-tenant', userId: 'user-1', conversationId: 'chat-1',
    messageId: 'event-read', text: 'counter',
  });
  assert.equal(read.result.result.value, 1, 'redelivery must not execute a stateful calculation twice');
  const duplicateRead = await bridge.handle('web', {
    tenantId: 'qa-tenant', userId: 'user-1', conversationId: 'chat-1',
    messageId: 'event-read', text: 'counter',
  });
  assert.equal(duplicateRead.status, 'duplicate');
  assert.equal(duplicateRead.duplicate, true);

  // A concurrent delivery of the same message is suppressed while the first send is pending.
  let releaseDelivery;
  let enteredDelivery;
  const deliveryEntered = new Promise((resolve) => { enteredDelivery = resolve; });
  const slowAdapter = createWebAdapter({
    sendReply: async () => {
      enteredDelivery();
      await new Promise((resolve) => { releaseDelivery = resolve; });
    },
  });
  const concurrentBridge = createAdapterBridge({ calc, adapters: [slowAdapter] });
  const concurrentPayload = { userId: 'u-2', messageId: 'same-event', text: '5*5' };
  const firstPromise = concurrentBridge.handle('web', concurrentPayload);
  await deliveryEntered;
  const parallelRetry = await concurrentBridge.handle('web', concurrentPayload);
  assert.equal(parallelRetry.status, 'duplicate_inflight');
  releaseDelivery();
  assert.equal((await firstPromise).status, 'replied');

  // A saturated cache rejects new IDs rather than evicting active in-flight protection.
  let releaseSaturated;
  let enteredSaturated;
  const saturatedEntered = new Promise((resolve) => { enteredSaturated = resolve; });
  const saturatedAdapter = createWebAdapter({
    sendReply: async () => {
      enteredSaturated();
      await new Promise((resolve) => { releaseSaturated = resolve; });
    },
  });
  const saturatedBridge = createAdapterBridge({ calc, adapters: [saturatedAdapter], maxDedupEntries: 1 });
  const activeMessage = saturatedBridge.handle('web', { userId: 'u-active', messageId: 'active', text: '9*9' });
  await saturatedEntered;
  const blockedMessage = await saturatedBridge.handle('web', { userId: 'u-active', messageId: 'new', text: '8*8' });
  assert.equal(blockedMessage.status, 'rejected');
  assert.equal(blockedMessage.reason, 'dedup_cache_full');
  const protectedRetry = await saturatedBridge.handle('web', { userId: 'u-active', messageId: 'active', text: '9*9' });
  assert.equal(protectedRetry.status, 'duplicate_inflight');
  releaseSaturated();
  assert.equal((await activeMessage).status, 'replied');

  // A failed send is retry-pending and cannot be evicted by a different message ID.
  const retryAdapter = createWebAdapter({ sendReply: async () => { throw new Error('offline'); } });
  const retryProtectedBridge = createAdapterBridge({ calc, adapters: [retryAdapter], maxDedupEntries: 1, dedupTtlMs: 60_000 });
  assert.equal((await retryProtectedBridge.handle('web', { userId: 'u-retry', messageId: 'pending', text: '4*4' })).status, 'delivery_failed');
  const blockedByPending = await retryProtectedBridge.handle('web', { userId: 'u-retry', messageId: 'next', text: '5*5' });
  assert.equal(blockedByPending.status, 'rejected');
  assert.equal(blockedByPending.reason, 'dedup_cache_full');

  // Cache size is bounded; the oldest delivered record is evicted when capacity is reached.
  const boundedBridge = createAdapterBridge({ calc, adapters: [createWebAdapter()], maxDedupEntries: 1 });
  const base = { userId: 'bounded-user' };
  assert.equal((await boundedBridge.handle('web', { ...base, messageId: 'old', text: '1+1' })).status, 'processed');
  assert.equal((await boundedBridge.handle('web', { ...base, messageId: 'new', text: '2+2' })).status, 'processed');
  assert.equal((await boundedBridge.handle('web', { ...base, messageId: 'old', text: '1+1' })).status, 'processed');

  // Provider/internal exceptions are not reflected in user-visible replies.
  const unsafeCalc = {
    execute() { throw new Error('secret=/srv/private/provider-key.json'); },
    clearSession() {},
  };
  const safeBridge = createAdapterBridge({ calc: unsafeCalc, adapters: [createWebAdapter()] });
  const safeFailure = await safeBridge.handle('web', { userId: 'u-safe', messageId: 'err-1', text: '2+2' });
  assert.match(safeFailure.reply, /tidak dapat memproses/);
  assert.doesNotMatch(safeFailure.reply, /private|provider-key|secret=/);

  assert.throws(() => createAdapterBridge({ calc, deduplicate: 'yes' }), /deduplicate/);
  assert.throws(() => createAdapterBridge({ calc, dedupTtlMs: 999 }), /dedupTtlMs/);
  assert.throws(() => createAdapterBridge({ calc, maxDedupEntries: 0 }), /maxDedupEntries/);
  calc.close();
};
