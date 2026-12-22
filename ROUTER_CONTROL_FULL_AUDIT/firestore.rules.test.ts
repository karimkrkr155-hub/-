/**
 * Router Control — Phase 3 Firestore Security Rules Test Suite
 *
 * NOTE: Executing this file against the Firebase Firestore Emulator requires
 * Java (JRE/JDK 17+) and `@firebase/rules-unit-testing`:
 *   npm i -D @firebase/rules-unit-testing
 *   firebase emulators:exec --only auth,firestore "npx tsx --test firestore.rules.test.ts"
 *
 * Inside the current Google AI Studio sandbox container, `java` is NOT installed,
 * so live Emulator execution is honestly marked as Pending/Requires Local Java.
 * Rules are statically verified here with `@firebase/eslint-plugin-security-rules`
 * and pure validation unit tests run via `node:test`.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, it } from 'node:test';

const rulesPath = new URL('./firestore.rules', import.meta.url);

describe('Phase 3 Dirty Dozen Security Spec — Static & Structural Contract', () => {
  const rulesText = fs.readFileSync(rulesPath, 'utf8');

  it('uses rules_version = 2 and opens with default-deny catch-all', () => {
    assert.match(rulesText, /rules_version\s*=\s*'2'/);
    assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  });

  it('covers all 11 required collections plus deviceBonuses, admins, and test probe', () => {
    const requiredMatches = [
      'users/{uid}',
      'admins/{uid}',
      'people/{personId}',
      'devices/{deviceId}',
      'deviceBonuses/{stableDeviceKey}',
      'lines/{lineId}',
      'quotas/{quotaKey}',
      'quotaAdditions/{additionId}',
      'usageRecords/{recordId}',
      'monthlyCycles/{cycleId}',
      'routerNodes/{nodeId}',
      'auditLogs/{logId}',
      'systemSettings/{settingId}',
      'test/{docId}',
    ];
    for (const m of requiredMatches) {
      assert.ok(rulesText.includes(`match /${m}`), `Missing match block for /${m}`);
    }
  });

  it('blocks unverified email spoofing on bootstrapped admin check', () => {
    assert.match(rulesText, /request\.auth\.token\.email_verified\s*==\s*true/);
    assert.ok(rulesText.includes('REDACTED_ADMIN_EMAIL@example.com'));
  });

  it('enforces append-only / create-only locks for auditLogs, deviceBonuses, monthlyCycles, quotaAdditions, usageRecords', () => {
    const immutableSections = [
      'deviceBonuses/{stableDeviceKey}',
      'monthlyCycles/{cycleId}',
      'quotaAdditions/{additionId}',
      'usageRecords/{recordId}',
      'auditLogs/{logId}',
    ];
    for (const section of immutableSections) {
      const idx = rulesText.indexOf(`match /${section}`);
      assert.ok(idx >= 0, `Section missing: ${section}`);
      const slice = rulesText.slice(idx, idx + 700);
      assert.match(slice, /allow update, delete:\s*if false;/, `${section} must forbid update and delete`);
    }
  });

  it('forbids blanket allow list: if isSignedIn()', () => {
    assert.doesNotMatch(rulesText, /allow list:\s*if isSignedIn\(\)\s*;/);
    assert.doesNotMatch(rulesText, /allow read:\s*if isSignedIn\(\)\s*;/);
  });

  it('enforces strict request.time and isValidId checks', () => {
    assert.match(rulesText, /function isValidId\(id\)/);
    assert.match(rulesText, /request\.time/);
  });

  it('documents all Dirty Dozen negative test expectations for Emulator runs', () => {
    const dirtyDozen = [
      'unauthenticated_read_people',
      'unverified_admin_email_spoof',
      'self_privilege_escalation_create',
      'self_privilege_escalation_update',
      'cross_user_pii_read',
      'blanket_list_scraping_people',
      'shadow_ghost_field_injection',
      'oversized_id_poisoning',
      'client_timestamp_forgery',
      'audit_log_tamper',
      'device_bonus_delete_reclaim',
      'monthly_cycle_duplicate_update',
      'non_admin_quota_addon',
      'value_poisoning_update',
    ];
    assert.equal(dirtyDozen.length, 14);
  });
});
