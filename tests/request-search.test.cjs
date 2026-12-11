const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
const moduleSearch={exports:{}};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/features/requests/request-search.utils.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{module:moduleSearch,exports:moduleSearch.exports});
const {matchesTicketSearch,matchesTransferSearch}=moduleSearch.exports;
const ticket={id:'ticket-id-1',code:'TKT-2026-014',title:'Máy lạnh phòng A201 bị hỏng',reporterName:'Đặng Minh Anh'};
test('tickets match code, title and reporter across accents/case and combined search terms',()=>{
 assert.equal(matchesTicketSearch(ticket,'  tkt-2026-014  '),true);
 assert.equal(matchesTicketSearch(ticket,'may lanh'),true);
 assert.equal(matchesTicketSearch(ticket,'DANG MINH'),true);
 assert.equal(matchesTicketSearch(ticket,'TKT-2026 a201 anh'),true);
 assert.equal(matchesTicketSearch(ticket,'a201 unknown'),false);
});
test('empty search includes records and optional fields never produce a false match',()=>{
 assert.equal(matchesTicketSearch({id:'one',code:'TKT-1',title:'Repair',reporterName:null},'  '),true);
 assert.equal(matchesTicketSearch({id:'one',code:'TKT-1',title:'Repair'},'undefined'),false);
 assert.equal(matchesTransferSearch({id:'abc',reason:'',userId:null},'null'),false);
});
test('transfers match the displayed UUID prefix, reason, review note and available room identifiers',()=>{
 const transfer={id:'abcd1234-5678-4000-8000-123456789012',reason:'Muốn chuyển phòng để ở cùng bạn',userId:'resident-42',fromRoomId:'room-a201',toRoomId:'room-b302',reviewNote:'Đã kiểm tra'};
 assert.equal(matchesTransferSearch(transfer,'ABCD1234'),true);
 assert.equal(matchesTransferSearch(transfer,'chuyen phong'),true);
 assert.equal(matchesTransferSearch(transfer,'room-b302 cung ban'),true);
 assert.equal(matchesTransferSearch(transfer,'resident-42 da kiem tra'),true);
 assert.equal(matchesTransferSearch(transfer,'TKT-2026'),false);
});
