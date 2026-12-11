const loadApiBoundaryModule = require('./helpers/api-boundary-modules.cjs');
const {test} = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
function load(file, mocks = {}) {const module={exports:{}};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module,exports:module.exports,require(name){if(name in mocks)return mocks[name];if(name.startsWith('.'))return load(path.resolve(path.dirname(file),name+'.ts'),mocks);return loadApiBoundaryModule(name) ?? require(name);}});return module.exports;}
const {metricsFilter,metricSummary}=load('src/features/tickets/ticket-insights.utils.ts', {
    '@/features/reports/report-dates.utils': load('src/features/reports/report-dates.utils.ts'),
});
const plain=x=>JSON.parse(JSON.stringify(x));
test('metrics filters preserve UTC range and omit ALL parameters',()=>{assert.deepEqual(plain(metricsFilter('','','ALL','ALL')),{});const range=metricsFilter('2026-11-01T00:00','2026-12-01T00:00','FACILITY','HIGH');assert.equal(range.from,new Date('2026-11-01T00:00').toISOString());assert.equal(range.priority,'HIGH');assert.throws(()=>metricsFilter('2026-11-01T00:00','2026-11-01T00:00','ALL','ALL'),/after/);assert.throws(()=>metricsFilter('2026-02-31T12:00','','ALL','ALL'),/valid/);});
test('zero duration/rate differs from missing sample data',()=>{assert.equal(metricSummary({firstResponse:{medianMinutes:null,sampleCount:0}},'FIRST_RESPONSE').value,'No samples');assert.equal(metricSummary({firstResponse:{medianMinutes:0,sampleCount:1}},'FIRST_RESPONSE').value,'0.0 min');assert.equal(metricSummary({responseSla:{breachRate:0,eligibleCount:2,breachedCount:0,excludedCount:1}},'RESPONSE_SLA').value,'0.0%');assert.equal(metricSummary({responseSla:{breachRate:null,eligibleCount:0,breachedCount:0,excludedCount:1}},'RESPONSE_SLA').value,'No eligible records');});
test('ratios and denominators come from server aggregates, not ticket status guesses',()=>{const result=metricSummary({ticketSla:{breachRate:0.25,breachedTicketCount:1,eligibleTicketCount:4}},'TICKET_SLA');assert.equal(result.value,'25.0%');assert.match(result.detail,/1\/4/);assert.equal(metricSummary({backlog:{openCount:2,inProgressCount:3,unassignedCount:1,resolvedAwaitingConfirmationCount:4,closedAwaitingReviewCount:1}},'BACKLOG').value,'5');});
test('paginated metric records use the real contract and LIVE cohort',async()=>{const calls=[];const client={get:async(...args)=>{calls.push(args);return {data:{result:{content:[],number:2,last:true}}};}};const api=load('src/features/tickets/ticket-insights.api.ts',{'@/services/api/axiosClient':{axiosClient:client}});await api.getTicketMetrics({priority:'URGENT'});const page=await api.getMetricRecords({priority:'HIGH'},'CLOSED_REOPEN',2,'2026-12-03T01:00:00Z');assert.equal(calls[0][0],'/api/tickets/metrics');assert.equal(calls[0][1].params.cohort,'LIVE');assert.equal(calls[1][0],'/api/tickets/metrics/records');assert.deepEqual(plain(calls[1][1].params),{priority:'HIGH',cohort:'LIVE',asOf:'2026-12-03T01:00:00Z',metric:'CLOSED_REOPEN',page:2,size:20});assert.equal(page.last,true);});
test('chart data preserves null, zero, ratios and independent duration scale',()=>{
 const {metricPlot}=load('src/features/tickets/ticket-metric-plot.utils.ts');
 const base={responseSla:{breachRate:0,eligibleCount:2,breachedCount:0},ticketSla:{breachRate:null},firstResponse:{medianMinutes:0,sampleCount:1},firstResolution:{medianMinutes:null,sampleCount:0},latestResolution:{medianMinutes:60,sampleCount:2}};
 assert.equal(metricPlot(base,'TICKET_SLA').fraction,null);
 assert.equal(metricPlot(base,'RESPONSE_SLA').fraction,0);
 assert.equal(metricPlot(base,'FIRST_RESPONSE').fraction,0);
 assert.equal(metricPlot(base,'FIRST_RESOLUTION').fraction,null);
 assert.equal(metricPlot(base,'LATEST_RESOLUTION').fraction,1);
 assert.equal(metricPlot({...base,ticketSla:{breachRate:0.25,breachedTicketCount:1,eligibleTicketCount:4}},'TICKET_SLA').fraction,0.25);
});
test('outcome segments use actual category counts rather than invented percentages',()=>{
 const {metricPlot}=load('src/features/tickets/ticket-metric-plot.utils.ts');
 const plot=metricPlot({closure:{studentConfirmedCount:2,autoClosedCount:1,adminClosedCount:0}},'CLOSURE');
 assert.deepEqual(plain(plot.segments.map(s=>s.count)),[2,1,0]);
});
