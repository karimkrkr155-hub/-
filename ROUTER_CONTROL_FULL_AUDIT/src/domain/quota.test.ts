import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialSandboxState } from '../data/sandboxSeed';
import {
  addPerson,
  addQuotaAddon,
  calculatePersonQuotaSnapshot,
  getNextCycleId,
  registerDevice,
  runMonthlyRenewal,
  setDeviceAccessState,
  updatePersonBaseQuota,
} from './quota';

test('manual add-on increases allowed balance without resetting previous usage', () => {
  const initial = createInitialSandboxState();
  const sara = initial.persons.find((p) => p.id === 'person-sara')!;
  const beforeCycle = initial.quotaCycles.find((c) => c.personId === sara.id)!;
  const beforeSnap = calculatePersonQuotaSnapshot(beforeCycle, sara);

  const res = addQuotaAddon(initial, {
    personId: sara.id,
    addedGB: 15,
    reason: 'تجربة إضافة يدوية',
  });
  assert.equal(res.ok, true);

  const afterCycle = res.state.quotaCycles.find((c) => c.personId === sara.id)!;
  const afterSnap = calculatePersonQuotaSnapshot(afterCycle, sara);

  assert.equal(afterSnap.usedGB, beforeSnap.usedGB);
  assert.equal(afterSnap.addonQuotaGB, beforeSnap.addonQuotaGB + 15);
  assert.equal(afterSnap.totalAllowedGB, beforeSnap.totalAllowedGB + 15);
  assert.equal(res.state.quotaAddons[0].expiresAtEndOfCycle, true);
});

test('new device receives 3GB bonus ONCE ONLY tied to stableDeviceKey', () => {
  const initial = createInitialSandboxState();
  const first = registerDevice(initial, {
    label: 'هاتف جديد 1',
    stableDeviceKey: 'UNIQUE-DEV-KEY-77',
    hostname: 'phone-new',
    macAddress: 'AA:11:22:33:44:55',
    lastIp: '192.168.1.90',
    personId: 'person-karim',
  });
  assert.equal(first.ok, true);
  assert.equal(first.state.devices[0].bonusGBGranted, 3);
  assert.equal(first.state.devices[0].isNewBonusGranted, true);

  const karimAfterFirst = first.state.quotaCycles.find(
    (c) => c.personId === 'person-karim' && c.id === first.state.currentCycleId
  )!;
  assert.equal(karimAfterFirst.deviceBonusGB, 6); // 3 existing + 3 new

  // Attempt re-registering same stableDeviceKey under a different IP/label
  const duplicate = registerDevice(first.state, {
    label: 'نفس الهاتف بـ IP جديد',
    stableDeviceKey: 'unique-dev-key-77',
    hostname: 'phone-new-2',
    macAddress: 'BB:11:22:33:44:99',
    lastIp: '192.168.1.99',
    personId: 'person-karim',
  });
  assert.equal(duplicate.ok, true);
  assert.equal(duplicate.state.devices[0].bonusGBGranted, 0);
  assert.equal(duplicate.state.devices[0].isNewBonusGranted, false);
  const karimAfterDup = duplicate.state.quotaCycles.find(
    (c) => c.personId === 'person-karim' && c.id === duplicate.state.currentCycleId
  )!;
  assert.equal(karimAfterDup.deviceBonusGB, 6); // Still 6, NOT 9
});

test('monthly renewal expires add-ons, prevents rollover, zeroes usage, and blocks duplicate execution', () => {
  const initial = createInitialSandboxState();
  const nextCycle = getNextCycleId(initial.currentCycleId);
  assert.equal(nextCycle, '2027-01');

  const renewed = runMonthlyRenewal(initial, nextCycle);
  assert.equal(renewed.ok, true);
  assert.equal(renewed.state.currentCycleId, nextCycle);

  const karim = renewed.state.persons.find((p) => p.id === 'person-karim')!;
  const karimNewCycle = renewed.state.quotaCycles.find(
    (c) => c.personId === karim.id && c.id === nextCycle
  )!;
  assert.equal(karimNewCycle.baseQuotaGB, karim.monthlyBaseQuotaGB);
  assert.equal(karimNewCycle.addonQuotaGB, 0);
  assert.equal(karimNewCycle.deviceBonusGB, 0);
  assert.equal(karimNewCycle.usedBytes, 0);
  assert.equal(karimNewCycle.idempotencyKey, 'person-karim__2027-01');

  // Trying to renew the same cycle again MUST fail and record duplicate prevention
  const duplicateAttempt = runMonthlyRenewal(renewed.state, nextCycle);
  assert.equal(duplicateAttempt.ok, false);
  assert.equal(
    duplicateAttempt.state.auditLogs[0].action,
    'MONTHLY_RENEWAL_SKIPPED_DUPLICATE'
  );
  const karimCyclesFor2027 = duplicateAttempt.state.quotaCycles.filter(
    (c) => c.personId === 'person-karim' && c.id === nextCycle
  );
  assert.equal(karimCyclesFor2027.length, 1);
});

test('exhaustion detection triggers correctly when used >= totalAllowed', () => {
  const initial = createInitialSandboxState();
  const family = initial.persons.find((p) => p.id === 'person-family')!;
  const familyCycle = initial.quotaCycles.find((c) => c.personId === family.id)!;
  const snap = calculatePersonQuotaSnapshot(familyCycle, family);
  assert.equal(snap.isExhausted, true);
  assert.equal(snap.remainingGB, 0);
});

test('addPerson, updateBaseQuota, and setDeviceAccessState preserve history and validate inputs', () => {
  const initial = createInitialSandboxState();
  const invalidPerson = addPerson(initial, {
    name: '   ',
    roleLabel: 'عضو',
    monthlyBaseQuotaGB: 20,
    activeLineId: 'line-home-main',
  });
  assert.equal(invalidPerson.ok, false);

  const added = addPerson(initial, {
    name: 'عمر',
    roleLabel: 'عضو',
    monthlyBaseQuotaGB: 40,
    activeLineId: 'line-home-main',
  });
  assert.equal(added.ok, true);
  const omar = added.state.persons.find((p) => p.name === 'عمر')!;
  const updated = updatePersonBaseQuota(added.state, omar.id, 55);
  assert.equal(updated.ok, true);
  assert.equal(
    updated.state.persons.find((p) => p.id === omar.id)?.monthlyBaseQuotaGB,
    55
  );

  const blocked = setDeviceAccessState(updated.state, 'dev-1', 'blocked');
  assert.equal(blocked.ok, true);
  assert.equal(
    blocked.state.devices.find((d) => d.id === 'dev-1')?.accessState,
    'blocked'
  );
  assert.equal(blocked.state.auditLogs[0].action, 'DEVICE_ACCESS_CHANGED');
});
