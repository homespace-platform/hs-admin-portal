import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './helpers/kyc-runtime.mjs';

const v = load('src/lib/price-model-view.ts');

test('stale vs fresh labels', () => {
  assert.equal(v.staleLabel(false), 'Còn mới');
  assert.equal(v.staleLabel(true, 30), 'Đã quá 30 ngày, nên cập nhật lại');
  assert.equal(v.daysText(5), '5 ngày trước');
  assert.equal(v.daysText(0), 'hôm nay');
  assert.equal(v.daysText(undefined), '');
});

test('small sample flag is below 30 rows', () => {
  assert.equal(v.isSmallSample(29), true);
  assert.equal(v.isSmallSample(30), false);
  assert.equal(v.isSmallSample(undefined), true);
});

test('missing optional sections yield empty lists', () => {
  assert.deepEqual([...v.list(undefined)], []);
  assert.deepEqual([...v.list(null)], []);
  assert.equal(v.list([1]).length, 1);
});

test('name labels, including unknown names', () => {
  assert.equal(v.labelOf(v.CATEGORY_LABELS, 'ROOM'), 'Phòng trọ');
  assert.equal(v.labelOf(v.CATEGORY_LABELS, 'APARTMENT'), 'Căn hộ');
  assert.equal(v.labelOf(v.CATEGORY_LABELS, 'HOUSE'), 'Nhà');
  assert.equal(v.labelOf(v.ZONE_LABELS, 'central'), 'Trung tâm');
  assert.equal(v.labelOf(v.ZONE_LABELS, 'ring'), 'Vành đai');
  assert.equal(v.labelOf(v.ZONE_LABELS, 'outer'), 'Ngoại thành');
  assert.equal(v.labelOf(v.ZONE_LABELS, 'weird'), 'weird');
  assert.equal(v.labelOf(v.ZONE_LABELS, 'toString'), 'toString');
  assert.equal(v.labelOf(v.ZONE_LABELS, null), '—');
});

test('ward-size buckets are shown in Vietnamese and the small-sample note names the count', () => {
  assert.equal(v.labelOf(v.WARD_SIZE_LABELS, '<=10 listings'), 'Phường có 10 tin trở xuống');
  assert.equal(v.labelOf(v.WARD_SIZE_LABELS, '>60 listings'), 'Phường có trên 60 tin');
  assert.equal(v.labelOf(v.WARD_SIZE_LABELS, '11-60 tin'), 'Phường có từ 11 đến 60 tin'); // older model files
  assert.equal(v.labelOf(v.WARD_SIZE_LABELS, 'something new'), 'something new');
  assert.match(v.smallSampleNote(1), /^Chỉ có 1 tin để kiểm tra nên con số này chưa đáng tin/);
  assert.match(v.smallSampleNote(undefined), /^Chỉ có 0 tin/);
});

test('percentage, score and date formatting', () => {
  assert.equal(v.pct(9.7), '9,7%'); // the API sends percent numbers, not fractions
  assert.equal(v.pct(36.94), '36,9%');
  assert.equal(v.pct(undefined), '—');
  assert.equal(v.pct(NaN), '—');
  assert.equal(v.score(0.876), '0,88');
  assert.equal(v.trainedDate('2026-11-05T10:00:00'), '05/11/2026');
  assert.equal(v.trainedDate('bad'), '—');
});
