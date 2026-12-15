const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),ts=require('typescript');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
function loader(mocks={}){const cache=new Map();return function load(file){file=path.resolve(file);if(cache.has(file))return cache.get(file).exports;const module={exports:{}};cache.set(file,module);vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{module,exports:module.exports,Date,require(name){if(name in mocks)return mocks[name];if(name.startsWith('@/')||name.startsWith('.')){const p=name.startsWith('@/')?path.resolve('src',name.slice(2)):path.resolve(path.dirname(file),name);return load(p+(fs.existsSync(p+'.ts')?'.ts':'.tsx'));}return require(name);}});return module.exports;};}
const load=loader(),{homeGreeting,homeTicketCounts,homeInvoiceSummary}=load('src/features/dashboard/student-home.utils.ts');
const plain=x=>JSON.parse(JSON.stringify(x));
test('ticket status counts keep resolved work awaiting confirmation, rejected and closed distinct',()=>{
 assert.deepEqual(plain(homeTicketCounts(['OPEN','IN_PROGRESS','RESOLVED','CLOSED','REJECTED','FUTURE_STATUS'].map(status=>({status})))),{total:6,active:2,awaiting:1,closed:1,rejected:1,other:1});
});
test('invoice summary prioritizes overdue/nearest deadlines, ignores paid and preserves API array order',()=>{
 const now=Date.parse('2026-11-17T08:00:00Z');const rows=[{id:'later',status:'UNPAID',amount:100,dueDate:'2026-11-25T00:00:00Z'},{id:'paid',status:'PAID',amount:500,dueDate:'2026-11-01T00:00:00Z'},{id:'late',status:' unpaid ',amount:200,dueDate:'2026-11-16T00:00:00Z'},{id:'undated',status:'UNPAID',amount:50,dueDate:'invalid'}];
 const before=JSON.stringify(rows);const result=homeInvoiceSummary(rows,now);assert.equal(result.next.id,'late');assert.equal(result.total,350);assert.equal(result.count,3);assert.equal(result.overdue,1);assert.equal(JSON.stringify(rows),before);
});
test('empty successful invoices have no deadline, greeting follows local hour',()=>{
 assert.equal(homeInvoiceSummary([]).next,null);assert.equal(homeInvoiceSummary([]).total,0);
 assert.equal(homeGreeting(0),'Good morning,');assert.equal(homeGreeting(12),'Good afternoon,');assert.equal(homeGreeting(18),'Good evening,');
});
const host=tag=>({children})=>React.createElement(tag,null,children);
const tokens=require('../src/theme/dormly-tokens');
const svgMock = {
 __esModule: true,
 ...Object.fromEntries(['default', 'Defs', 'LinearGradient', 'Path', 'Rect', 'Stop'].map((name) => [name, () => null])),
};
const uiLoad=loader({'react-native-svg':svgMock,'@/theme/theme':{...tokens,resolveButtonColors:require('../src/theme/button-colors.ts').resolveButtonColors,DormlyTypography:tokens.DormlyTypographyPlatforms.default},'react-native':{View:host('div'),Text:host('span'),TouchableOpacity:host('button'),Pressable:host('button'),useWindowDimensions:()=>({width:390,fontScale:1}),ActivityIndicator:()=>null},'@expo/vector-icons':{Ionicons:()=>null},'expo-router':{useRouter:()=>({push(){}})}});
function render(file,props){return renderToStaticMarkup(React.createElement(uiLoad(file).default,props));}
const query=(data,changes={})=>({data,isPending:false,isError:false,refetch(){},...changes});
test('ticket loading/error states never show zero counts or stale cached status',()=>{
 const file='src/features/dashboard/components/HomeTicketsStatus.tsx';
 const error=render(file,{query:query([{status:'OPEN'}],{isError:true})});assert.match(error,/Could not refresh ticket status/);assert.match(error,/Try again/);assert.doesNotMatch(error,/Active|No tickets yet|Tickets · 1/);
 const loading=render(file,{query:query(undefined,{isPending:true})});assert.match(loading,/Loading ticket status/);assert.doesNotMatch(loading,/No tickets yet|Active/);
 assert.match(render(file,{query:query([])}),/No tickets yet/);
});
test('invoice failures cannot look paid and a missing room does not show a sample room or fee',()=>{
 const bills=render('src/features/dashboard/components/HomeBills.tsx',{query:query([],{isError:true}),now:Date.now()});assert.match(bills,/Could not refresh invoices/);assert.doesNotMatch(bills,/Nothing due/);
 const room=render('src/features/dashboard/components/HomeRoomCard.tsx',{query:query({hasCurrentRoom:false})});assert.match(room,/No room assigned/);assert.doesNotMatch(room,/800K|A365|residents/);
});
