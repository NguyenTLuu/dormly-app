const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
test('payment demo simulates locally, never loads a payment API and preserves the actual invoice',()=>{
 let cursor=0;const states=[];
 const react={useState(initial){const i=cursor++;if(!(i in states))states[i]=initial;return [states[i],next=>{states[i]=typeof next==='function'?next(states[i]):next;}];}};
 const module={exports:{}}; const source=ts.transpileModule(fs.readFileSync('src/features/invoices/components/InvoicePaymentDemo.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const dependencies = {
     react,
     'react/jsx-runtime': require('react/jsx-runtime'),
     'react-native': { View: 'View', Text: 'Text', TouchableOpacity: 'Button' },
     '@expo/vector-icons': { Ionicons: 'Icon' },
     '@/components/ui/ActionButton': { LabeledButton: 'Button', ButtonLabel: 'Text' },
     '@/features/account/student-services.utils': require('../src/features/account/student-services.utils.ts'),
     '@/features/invoices/invoice-billing.utils': require('../src/features/invoices/invoice-billing.utils.ts'),
 };
 vm.runInNewContext(source, {
     module,
     exports: module.exports,
     require(name) {
         if (Object.hasOwn(dependencies, name)) return dependencies[name];
         throw Error('Unexpected dependency: ' + name);
     },
 });
 const invoice=Object.freeze({id:'mine',status:'UNPAID',amount:100000,month:'2026-11',feeCategory:'WATER',studentId:'resident'});
 function render(value=invoice){cursor=0;return module.exports.default({invoice:value});}
 function text(node){if(typeof node==='string')return node;if(!node?.props)return '';return [require('./helpers/labeled-button-mock.cjs').labeledChildren(node.props.children)].flat(Infinity).map(text).join('');}
 function buttons(node,out=[]){if(!node?.props)return out;if(node.type==='Button')out.push(node);[node.props.children].flat(Infinity).forEach(child=>buttons(child,out));return out;}
 let tree=render();assert.match(text(tree),/Demo only/);buttons(tree).find(button=>text(button)==='Simulate payment (demo)').props.onPress();tree=render();assert.match(text(tree),/Demo completed/);assert.match(text(tree),/actual invoice remains UNPAID/);assert.equal(invoice.status,'UNPAID');
 buttons(tree).find(button=>text(button)==='Cash at office').props.onPress();tree=render();assert.match(text(tree),/Cash receipt preview/);assert.ok(!text(tree).includes('Demo completed'));
 const paid=buttons(render({...invoice,status:'PAID'})).find(button=>text(button)==='Simulate payment (demo)');assert.equal(paid.props.disabled,true);
});
