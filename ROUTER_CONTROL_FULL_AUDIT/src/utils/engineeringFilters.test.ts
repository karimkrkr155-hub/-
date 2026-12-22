import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGINEERING_TASKS, TOOLS_MAP } from '../data/engineeringData';
import {
  buildPhaseOneMarkdownReport,
  computeExecutionSummary,
  filterTasks,
  filterTools,
} from './engineeringFilters';

test('TOOLS_MAP documents exactly 37 unique tools with unified FCM', () => {
  assert.equal(TOOLS_MAP.length, 37);
  const ids = new Set(TOOLS_MAP.map((t) => t.id));
  assert.equal(ids.size, 37);

  const fcm12 = TOOLS_MAP.find((t) => t.id === 12);
  const fcm36 = TOOLS_MAP.find((t) => t.id === 36);
  assert.ok(fcm12 && fcm36);
  assert.equal(fcm12.unifiedWithId, 36);
  assert.equal(fcm36.unifiedWithId, 12);
});

test('filterTasks filters by status, phase, and Arabic/English search accurately', () => {
  const hwTasks = filterTasks(ENGINEERING_TASKS, {
    search: '',
    status: 'Requires Hardware',
    phase: 'all',
  });
  assert.ok(hwTasks.length >= 4);
  assert.ok(hwTasks.every((t) => t.status === 'Requires Hardware'));

  const nftResults = filterTasks(ENGINEERING_TASKS, {
    search: 'nftables',
    status: 'all',
    phase: 'all',
  });
  assert.equal(nftResults.length, 1);
  assert.equal(nftResults[0].id, 'P5-NFT');

  const phase1Only = filterTasks(ENGINEERING_TASKS, {
    search: '',
    status: 'all',
    phase: 1,
  });
  assert.ok(phase1Only.every((t) => t.phase === 1));
  assert.ok(phase1Only.length >= 6);

  const none = filterTasks(ENGINEERING_TASKS, {
    search: 'nonexistent-xyz-999',
    status: 'all',
    phase: 'all',
  });
  assert.equal(none.length, 0);
});

test('filterTools filters across categories, availability, and names', () => {
  const available = filterTools(TOOLS_MAP, {
    search: '',
    category: 'all',
    availability: 'available_now',
  });
  assert.ok(available.some((t) => t.name === 'React'));
  assert.ok(!available.some((t) => t.name === 'OpenWrt'));

  const hw = filterTools(TOOLS_MAP, {
    search: '',
    category: 'محرك الشبكة والتحكم الفعلي',
    availability: 'requires_hardware',
  });
  assert.equal(hw.length, 11);

  const wireguard = filterTools(TOOLS_MAP, {
    search: 'wireguard',
    category: 'all',
    availability: 'all',
  });
  assert.equal(wireguard.length, 1);
  assert.equal(wireguard[0].id, 23);
});

test('computeExecutionSummary matches raw dataset totals with zero fabrication', () => {
  const summary = computeExecutionSummary(ENGINEERING_TASKS, TOOLS_MAP);
  assert.equal(summary.totalTasks, ENGINEERING_TASKS.length);
  assert.equal(
    summary.completedTasks +
      summary.inProgressTasks +
      summary.notStartedTasks +
      summary.requiresConfigTasks +
      summary.requiresHardwareTasks +
      summary.blockedOrFailedTasks,
    summary.totalTasks
  );
  assert.equal(
    summary.implementedCount + summary.plannedCount + summary.externalDependencyCount,
    summary.totalTasks
  );
  assert.equal(summary.totalTools, 37);
  assert.ok(summary.availableToolsCount >= 6);
  assert.equal(summary.hardwareToolsCount, 11);
});

test('buildPhaseOneMarkdownReport includes real counts and Phase 3 Firebase status', () => {
  const report = buildPhaseOneMarkdownReport(ENGINEERING_TASKS, TOOLS_MAP);
  assert.match(report, /إجمالي الأدوات الموثقة: 37/);
  assert.match(report, /Firebase Authentication/);
  assert.match(report, /بدون Billing/);
});
