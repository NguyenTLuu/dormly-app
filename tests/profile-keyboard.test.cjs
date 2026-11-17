const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const jsx = require('react/jsx-runtime');

function editor(platform, visible = true) {
    const listeners = {}, frames = new Map(), calls = [], cleanups = [];
    const stateValues = [];
    let viewportBottom = 800;
    let removed = 0, dismissed = 0, closed = 0, nextFrame = 0;
    const native = Object.fromEntries(['KeyboardAvoidingView', 'Modal', 'ScrollView', 'Text', 'TextInput', 'TouchableOpacity', 'View'].map(name => [name, name]));
    native.useWindowDimensions = () => ({ height: 800 });
    native.Platform = { OS: platform };
    native.Keyboard = { addListener: (event, fn) => { listeners[event] = fn; return { remove() { removed++; delete listeners[event]; } }; }, dismiss: () => { dismissed++; } };
    const react = { __esModule: true, useState: value => [value, next => stateValues.push(next)], useCallback: fn => fn, useRef: value => ({ current: value }), useEffect: fn => { const cleanup = fn(); if (cleanup) cleanups.push(cleanup); }, forwardRef: fn => props => fn(props, props.ref) };
    react.default = react;
    const module = { exports: {} };
    const source = ts.transpileModule(fs.readFileSync('src/components/student-profile/StudentProfileEditModal.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    vm.runInNewContext(source, { module, exports: module.exports, requestAnimationFrame: fn => { const id = ++nextFrame; frames.set(id, fn); return id; }, cancelAnimationFrame: id => frames.delete(id), require: name => {
        if (name === 'react') return react;
        if (name === 'react/jsx-runtime') return jsx;
        if (name === 'react-native') return native;
        if (name === '@expo/vector-icons') return { Ionicons: 'Icon' };
        if (name === 'react-native-safe-area-context') return { useSafeAreaInsets: () => ({ bottom: 24, top: 24 }) };
        if (name === 'sonner-native') return { toast: { error() {} } };
        if (name === '@/utils/student-contact') return require('../src/utils/student-contact.ts');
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
        if (element.type === 'ScrollView') element.props.ref.current = { scrollResponderScrollNativeHandleToKeyboard: (...args) => calls.push(['reveal', ...args]) };
        const children = element.props?.children;
        (Array.isArray(children) ? children : [children]).forEach(walk);
    }
    walk(module.exports.default({ visible, form: { fullName: 'Resident', studentId: 'ID', major: 'IT', email: 'r@example.com', phone: '0900000000', dob: '01/01/2000' }, onClose: () => { closed++; }, onSave() {}, onChange() {} }));
    return { stateValues, resize: bottom => { viewportBottom = bottom; }, inputs, elements, calls, listeners, frames, flush() { const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn()); }, cleanup() { cleanups.forEach(fn => fn()); }, counts: () => ({ removed, dismissed, closed }) };
}

test('focused birth-date input is revealed again after keyboard opening and modal resize', () => {
    const state = editor('android');
    const birth = state.inputs['Date of birth'];
    birth.props.onFocus(); state.flush();
    state.listeners.keyboardDidShow({ endCoordinates: { screenY: 500 } }); state.flush();
    state.elements.find(item => item.type === 'ScrollView').props.onLayout(); state.flush();
    const reveals = state.calls.filter(call => call[0] === 'reveal');
    assert.equal(reveals.length, 3);
    assert.ok(reveals.every(call => call[1].label === 'Date of birth' && call[2] === 24 && call[3] === true));
    birth.props.onBlur(); state.listeners.keyboardDidShow({ endCoordinates: { screenY: 500 } }); state.flush();
    assert.equal(state.calls.filter(call => call[0] === 'reveal').length, 3);
});
test('modal reserves actual keyboard overlap on both platforms without double shrinking', () => {
    for (const platform of ['android', 'ios']) {
        const state = editor(platform);
        const viewport = state.elements.find(item => item.type === 'View' && item.props.ref);
        state.listeners.keyboardDidShow({ endCoordinates: { screenY: 500 } });
        assert.equal(state.stateValues.at(-1), 300);
        state.resize(500); viewport.props.onLayout();
        assert.equal(state.stateValues.at(-1), 0);
        state.resize(800); viewport.props.onLayout();
        assert.equal(state.stateValues.at(-1), 300);
        state.listeners.keyboardWillChangeFrame({ endCoordinates: { screenY: 450 } });
        assert.equal(state.stateValues.at(-1), 350);
        state.listeners.keyboardDidHide();
        assert.equal(state.stateValues.at(-1), 0);
        const scroll = state.elements.find(item => item.type === 'ScrollView');
        assert.equal(scroll.props.style.flexShrink, 1);
        assert.equal(scroll.props.automaticallyAdjustKeyboardInsets, false);
    }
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
test('closing removes keyboard listeners and cancels pending focus scrolling', () => {
    const state = editor('android');
    state.inputs['Email address'].props.onFocus();
    assert.equal(state.frames.size, 1);
    state.cleanup();
    assert.equal(state.frames.size, 0);
    assert.equal(state.counts().removed, 3);
    assert.equal(Object.keys(editor('android', false).listeners).length, 0);
});
