const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const jsx = require('react/jsx-runtime');

function editor(platform, visible = true, pending = false) {
    const listeners = {}, frames = new Map(), calls = [], cleanups = [];
    const stateValues = [], changes = [];
    let saved = 0;
    let viewportBottom = 800;
    let removed = 0, dismissed = 0, closed = 0, nextFrame = 0;
    const native = Object.fromEntries(['KeyboardAvoidingView', 'Modal', 'ScrollView', 'Text', 'TextInput', 'TouchableOpacity', 'View'].map(name => [name, name]));
    native.useWindowDimensions = () => ({ height: 800 });
    native.Platform = { OS: platform };
    native.Keyboard = { addListener: (event, fn) => { listeners[event] = fn; return { remove() { removed++; delete listeners[event]; } }; }, dismiss: () => { dismissed++; } };
    const react = { __esModule: true, useState: value => [value, next => stateValues.push(next)], useCallback: fn => fn, useRef: value => ({ current: value }), useEffect: fn => { const cleanup = fn(); if (cleanup) cleanups.push(cleanup); }, forwardRef: fn => props => fn(props, props.ref) };
    react.default = react;
    const module = { exports: {} };
    const source = ts.transpileModule(fs.readFileSync('src/features/account/components/StudentProfileEditModal.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    vm.runInNewContext(source, { module, exports: module.exports, requestAnimationFrame: fn => { const id = ++nextFrame; frames.set(id, fn); return id; }, cancelAnimationFrame: id => frames.delete(id), require: name => {
        if (name === 'react') return react;
        if (name === 'react/jsx-runtime') return jsx;
        if (name === 'react-native') return native;
        if (name === '@/theme/theme') return require('../src/theme/dormly-tokens.js');
        if (name === '@/components/ui/ActionButton') return { LabeledButton: require('./helpers/labeled-button-mock.cjs').labeledButtonMock(native.TouchableOpacity, native.Text), ButtonLabel: native.Text };
        if (name === '@/components/forms/KeyboardAwareScrollView') return { KeyboardAwareScrollView: 'ScrollView' };
        if (name === '@expo/vector-icons') return { Ionicons: 'Icon' };
        if (name === 'react-native-safe-area-context') return { useSafeAreaInsets: () => ({ bottom: 24, top: 24 }) };
        if (name === 'sonner-native') return { toast: { error() {} } };
        if (name === '@/features/account/student-contact.utils') return require('../src/features/account/student-contact.utils.ts');
        if (name === '@/utils/date-time-input') return require('../src/utils/date-time-input.ts');
        throw new Error(name);
    } });
    const inputs = {}, elements = [];
    function walk(element) {
        if (!element || typeof element !== 'object') return;
        if (typeof element.type === 'function') { walk(element.type(element.props)); return; }
        elements.push(element);
        if (element.type === 'View' && element.props.ref) element.props.ref.current = { measureInWindow: fn => fn(0, 0, 400, viewportBottom) };
        if (element.type === 'TextInput') {
            const label = element.props.accessibilityLabel;
            const instance = { label, focus: () => calls.push(['focus', label]) };
            element.props.ref.current = instance; inputs[label] = element;
        }
        if (element.type === 'ScrollView' && element.props.ref) element.props.ref.current = { scrollResponderScrollNativeHandleToKeyboard: (...args) => calls.push(['reveal', ...args]) };
        const children = element.props?.children;
        (Array.isArray(children) ? children : [children]).forEach(walk);
    }
    walk(module.exports.default({ visible, form: { fullName: 'Resident', studentId: 'ID', major: 'IT', email: 'r@example.com', phone: '0900000000', dob: '01/01/2000' }, onClose: () => { closed++; }, onSave() { saved++; }, onChange(value) { changes.push(value); }, pending }));
    return { stateValues, changes, saved: () => saved, resize: bottom => { viewportBottom = bottom; }, inputs, elements, calls, listeners, frames, flush() { const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn()); }, cleanup() { cleanups.forEach(fn => fn()); }, counts: () => ({ removed, dismissed, closed }) };
}

test('contact modal delegates keyboard ownership without a second overlap calculation', () => {
    for (const platform of ['android', 'ios']) {
        const state = editor(platform);
        assert.equal(Object.keys(state.listeners).length, 0, 'no local keyboard event subscriptions');
        assert.equal(state.frames.size, 0, 'no JS frame-by-frame reveal loop');
        const scroll = state.elements.find(item => item.type === 'ScrollView');
        assert.ok(scroll);
        assert.equal(scroll.props.automaticallyAdjustKeyboardInsets, false);
        assert.equal(scroll.props.keyboardShouldPersistTaps, 'handled');
        assert.equal(scroll.props.contentContainerStyle.paddingBottom, 48);
        assert.equal(state.inputs['Email address'].props.value, 'r@example.com');
        assert.equal(state.inputs['Phone number'].props.value, '0900000000');
        assert.equal(state.inputs['Date of birth'].props.value, '01/01/2000');
    }
});

test('contact input changes preserve other form values and existing keyboard types', () => {
    const state = editor('android');
    state.inputs['Email address'].props.onChangeText('updated@example.com');
    assert.equal(state.changes[0].email, 'updated@example.com');
    assert.equal(state.changes[0].phone, '0900000000');
    assert.equal(state.changes[0].dob, '01/01/2000');
    assert.equal(state.changes[0].fullName, 'Resident');
    assert.equal(state.inputs['Email address'].props.keyboardType, 'email-address');
    assert.equal(state.inputs['Phone number'].props.keyboardType, 'phone-pad');
    assert.equal(state.inputs['Date of birth'].props.returnKeyType, 'done');
    assert.equal(state.inputs['Email address'].props.submitBehavior, 'submit');
    assert.equal(state.inputs['Phone number'].props.submitBehavior, 'submit');
    assert.equal(state.inputs['Date of birth'].props.editable, true);
});

test('Next moves through contact fields; Done and closing dismiss the keyboard', () => {
    const state = editor('ios');
    state.inputs['Email address'].props.onSubmitEditing();
    state.inputs['Phone number'].props.onSubmitEditing();
    assert.deepEqual(state.calls.filter(call => call[0] === 'focus').map(call => call[1]), ['Phone number', 'Date of birth']);
    state.inputs['Date of birth'].props.onSubmitEditing();
    state.elements.find(item => item.type === 'Modal').props.onRequestClose();
    assert.equal(state.counts().dismissed, 2);
    assert.equal(state.counts().closed, 1);
});
test('closing keeps the existing dismiss and close callbacks without local keyboard listeners', () => {
    const state = editor('android');
    state.elements.find(item => item.type === 'Modal').props.onRequestClose();
    assert.equal(state.counts().dismissed, 1);
    assert.equal(state.counts().closed, 1);
    assert.equal(state.counts().removed, 0);
    assert.equal(state.frames.size, 0);
    assert.equal(Object.keys(editor('android', false).listeners).length, 0);
});

test('pending profile submission still prevents save and locks contact editing', () => {
    const state = editor('android', true, true);
    for (const field of Object.values(state.inputs)) assert.equal(field.props.editable, false);
    const save = state.elements.find(item => item.type === 'TouchableOpacity' && item.props.disabled === true);
    assert.ok(save); save.props.onPress(); assert.equal(state.saved(), 0);
});
