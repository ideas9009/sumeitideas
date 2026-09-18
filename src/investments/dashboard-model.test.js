import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLayout, moveTile, monthSummary, billingSummary, validBillingDate, snapWidgetSize, snapWidgetDimensions, widgetPixels, widgetHeightPixels } from './dashboard-model.js';
import { emptyData, normalizeSettings, parseBackup } from './model.js';

test('layouts sanitize unknown IDs, duplicate IDs and sizes without losing tiles',()=>{
  const layout=normalizeLayout({version:3,order:['recent','recent','invalid'],sizes:{recent:'huge',net:'small'}});
  assert.equal(layout.order[0],'recent');assert.equal(layout.order.length,10);assert.equal(new Set(layout.order).size,10);
  assert.equal(layout.sizes.recent,'medium');assert.equal(layout.sizes.net,'small');
});
test('moving tiles in either direction and ignoring invalid moves',()=>{
  const layout=normalizeLayout();const moved=moveTile(layout,'net','upcoming');
  assert.equal(moved.order.at(-1),'net');assert.equal(layout.order[0],'net');
  assert.equal(moveTile(moved,'net','spending').order[0],'net');
  assert.deepEqual(moveTile(layout,'unknown','recent'),layout);
});
test('legacy overview migrates to four independently sized summaries',()=>{
  const layout=normalizeLayout({version:2,order:['overview','upcoming','recent'],sizes:{recent:'large'}});
  assert.deepEqual(layout.order.slice(0,4),['net','spending','earned','recurring']);
  assert.equal(layout.order.includes('overview'),false);assert.equal(layout.sizes.net,'small');assert.equal(layout.sizes.recent,'large');
});
test('corner sizing snaps both width and height to supported sizes',()=>{
  assert.equal(snapWidgetSize(240,140,240),'small');assert.equal(snapWidgetSize(496,140,240),'medium');
  assert.equal(snapWidgetSize(1008,230,240),'large');assert.equal(snapWidgetSize(240,350,240),'large');
});
test('independent resizing supports three columns and height-only adjustments',()=>{
  assert.deepEqual(snapWidgetDimensions(752,281,240),{width:1.5,height:.5});
  assert.deepEqual(snapWidgetDimensions(240,752,240),{width:1,height:1.5});
  assert.deepEqual(snapWidgetDimensions(9999,9999,240,16,2),{width:2,height:3});
  assert.deepEqual(snapWidgetDimensions(1,1,240),{width:1,height:.5});
  assert.deepEqual(normalizeLayout({dimensions:{net:{width:.5,height:.1}}}).dimensions.net,{width:1,height:.5});
});
test('explicit dimensions persist through backup and reorder and are sanitized',()=>{
  const settings=normalizeSettings({dashboardLayout:{version:3,dimensions:{net:{columns:3,height:280},earned:{columns:99,height:9999}}}});
  const store={data:emptyData(),settings};
  assert.deepEqual(parseBackup(JSON.stringify(store),store),store);
  assert.deepEqual(moveTile(settings.dashboardLayout,'net','earned').dimensions.net,{width:3,height:2});
  assert.deepEqual(settings.dashboardLayout.dimensions.earned,{width:3,height:3});
});
test('layout survives settings normalization and backup round trip',()=>{
  const store={data:emptyData(),settings:normalizeSettings({dashboardLayout:moveTile(normalizeLayout(),'recent','net')})};
  assert.deepEqual(parseBackup(JSON.stringify(store),store),store);
});
test('all half-unit combinations share equal axes and round trip without drift',()=>{
  for(const half of [72.25,125,190.375])for(const width of [1,1.5,2,2.5,3])for(const height of [.5,1,1.5,2,2.5,3]){
    const w=widgetPixels(width,half),h=widgetHeightPixels(height,half);
    if(width===height)assert.equal(w,h);
    if(height===.5)assert.equal(h,widgetPixels(1,half)/2);
    assert.deepEqual(snapWidgetDimensions(w,h,half),{width,height});
    assert.deepEqual(normalizeLayout({dimensions:{net:{width,height}}}).dimensions.net,{width,height});
  }
});
test('month-to-date comparison crosses years and excludes future records',()=>{
  const data={...emptyData(),investments:[{amount:10,purchaseDate:'2026-01-05'},{amount:90,purchaseDate:'2026-01-20'},{amount:8,purchaseDate:'2025-12-05'},{amount:100,purchaseDate:'2025-12-20'}]};
  const summary=monthSummary(data,'2026-01-10');
  assert.equal(summary.current.expenses,10);assert.equal(summary.previous.expenses,8);assert.equal(summary.previousEnd,'2025-12-10');
});
test('previous month cutoff clamps for February including leap years',()=>{
  assert.equal(monthSummary(emptyData(),'2024-03-31').previousEnd,'2024-02-29');
  assert.equal(monthSummary(emptyData(),'2025-03-31').previousEnd,'2025-02-28');
});
test('billing uses only explicit valid dates, counts overdue and includes boundaries',()=>{
  const rows=[{amount:2,nextBillingDate:'2026-12-20'},{amount:5,nextBillingDate:'2027-01-19'},{amount:99,nextBillingDate:'2027-01-20'},{amount:7,nextBillingDate:'2026-12-19'},{amount:50},{amount:10,nextBillingDate:'2026-02-30'}];
  const result=billingSummary(rows,'2026-12-20');assert.equal(result.total,7);assert.equal(result.upcoming.length,2);assert.equal(result.overdue,1);assert.equal(result.missing,2);
  assert.equal(validBillingDate('2024-02-29'),true);assert.equal(validBillingDate('2025-02-29'),false);
});
