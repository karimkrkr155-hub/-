import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  isValidCycleIdFormat,
  isValidFirestoreId,
  isValidStableDeviceKey,
  makeQuotaDocKey,
  normalizeStableDeviceKey,
  validateAddonInput,
  validateDeviceInput,
  validatePersonInput,
} from './validation';

describe('Phase 3 Firebase Validation & Normalization Guards', () => {
  it('validates Firestore IDs and rejects oversized or unsafe path payloads', () => {
    assert.equal(isValidFirestoreId('person_123-abc'), true);
    assert.equal(isValidFirestoreId(''), false);
    assert.equal(isValidFirestoreId('a'.repeat(129)), false);
    assert.equal(isValidFirestoreId('../etc/passwd'), false);
    assert.equal(isValidFirestoreId('bad id with spaces'), false);
  });

  it('normalizes stableDeviceKey consistently regardless of MAC formatting or case', () => {
    assert.equal(normalizeStableDeviceKey('AA:BB:CC:11:22:33'), 'aa-bb-cc-11-22-33');
    assert.equal(normalizeStableDeviceKey('  iPhone_Karim.01  '), 'iphone_karim-01');
    assert.equal(isValidStableDeviceKey('aa-bb-cc-11-22-33'), true);
    assert.equal(isValidStableDeviceKey('A'), false);
    assert.equal(isValidStableDeviceKey('UPPER'), false);
  });

  it('validates YYYY-MM cycle format and deterministic quota doc key', () => {
    assert.equal(isValidCycleIdFormat('2026-12'), true);
    assert.equal(isValidCycleIdFormat('2026-13'), false);
    assert.equal(isValidCycleIdFormat('26-12'), false);
    assert.equal(makeQuotaDocKey('person-1', '2026-12'), 'person-1__2026-12');
  });

  it('validates person, addon, and device inputs against blueprint bounds', () => {
    assert.equal(
      validatePersonInput({ name: 'أحمد', roleLabel: 'عضو', monthlyBaseQuotaGB: 50, activeLineId: 'line-1' }).ok,
      true
    );
    assert.equal(
      validatePersonInput({ name: 'أحمد', roleLabel: 'عضو', monthlyBaseQuotaGB: -5, activeLineId: 'line-1' }).ok,
      false
    );
    assert.equal(
      validateAddonInput({ personId: 'person-1', addedGB: 10, reason: 'باقة إضافية' }).ok,
      true
    );
    assert.equal(
      validateAddonInput({ personId: '../bad', addedGB: 10, reason: 'اختبار' }).ok,
      false
    );
    const deviceRes = validateDeviceInput({
      label: 'هاتف أحمد',
      stableDeviceKey: 'AA:BB:CC:44:55:66',
      hostname: 'ahmed-phone',
      macAddress: 'aa:bb:cc:44:55:66',
      lastIp: '192.168.1.50',
      personId: 'person-1',
    });
    assert.equal(deviceRes.ok, true);
    if (deviceRes.ok) {
      assert.equal(deviceRes.value.stableDeviceKey, 'aa-bb-cc-44-55-66');
      assert.equal(deviceRes.value.macAddress, 'AA:BB:CC:44:55:66');
    }
  });
});
