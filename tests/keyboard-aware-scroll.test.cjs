const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const jsx = require('react/jsx-runtime');

function harness(props = {}) {
    let cursor = 0, mounted = false, focused, bottom = 800;
    const hooks = [], effects = [], listeners = {}, frames = new Map(), calls = [];
    let nextFrame = 0, removed = 0;
    const react = { __esModule: true, forwardRef: fn => fn,
        useRef(value) { const index = cursor++; return hooks[index] ??= { current: value }; },
        useState(value) { const index = cursor++; hooks[index] ??= value; return [hooks[index], value => { hooks[index] = value; }]; },
        useCallback: fn => fn, useImperativeHandle() {},
        useEffect(fn) { if (!mounted) effects.push(fn); },
    }; react.default = react;
    const native = { ScrollView: 'ScrollView', TextInput: { State: { currentlyFocusedInput: () => focused } },
        StyleSheet: { flatten: value => Array.isArray(value) ? Object.assign({}, ...value) : value },
        Keyboard: { metrics: () => undefined, addListener(event, fn) { listeners[event] = fn; return { remove() { removed++; delete listeners[event]; } }; } },
    };
    const module = { exports: {} };
    const source = ts.transpileModule(fs.readFileSync('src/components/KeyboardAwareScrollView.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    vm.runInNewContext(source, { module, exports: module.exports,
        requestAnimationFrame(fn) { const id = ++nextFrame; frames.set(id, fn); return id; }, cancelAnimationFrame: id => frames.delete(id),
        require(name) { if (name === 'react') return react; if (name === 'react-native') return native; if (name === 'react/jsx-runtime') return jsx; throw Error(name); },
    });
    function render() { cursor = 0; const tree = module.exports.KeyboardAwareScrollView(props, null);
        tree.props.ref.current = { getNativeScrollRef: () => ({ measureInWindow: fn => fn(0, 0, 400, bottom) }), scrollResponderScrollNativeHandleToKeyboard: (...args) => calls.push(args) };
        if (!mounted) { effects.forEach(fn => { const cleanup = fn(); if (cleanup) cleanups.push(cleanup); }); mounted = true; }
        return tree;
    }
    const cleanups = [];
    return { render, listeners, calls, frames, focus(value) { focused = value; }, resize(value) { bottom = value; },
        flush() { const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn()); }, cleanup() { cleanups.forEach(fn => fn()); }, removed: () => removed };
}
const keyboard = screenY => ({ endCoordinates: { screenY } });
const padding = tree => tree.props.contentContainerStyle.at(-1).paddingBottom;

test('keyboard overlay adds measured overlap; resized native window gets no duplicate padding', () => {
    const state = harness({ contentContainerStyle: { paddingBottom: 40 } });
    state.render(); state.listeners.keyboardDidShow(keyboard(500));
    assert.equal(padding(state.render()), 364);
    state.resize(500); state.render().props.onLayout({});
    assert.equal(padding(state.render()), 40);
    state.listeners.keyboardDidHide();
    assert.equal(padding(state.render()), 40);
});
test('focus changes and keyboard frame changes reveal the current input after content layout', () => {
    const state = harness(); const input = {}; state.render(); state.focus(input);
    state.render().props.onFocus({}); state.listeners.keyboardDidShow(keyboard(500)); state.flush();
    assert.equal(state.calls.length, 1); assert.equal(state.calls[0][0], input);
    state.listeners.keyboardWillChangeFrame(keyboard(450));
    state.render().props.onContentSizeChange(400, 1200); state.flush();
    assert.equal(state.calls.length, 2); assert.equal(padding(state.render()), 374);
    state.render().props.onBlur({}); state.render().props.onContentSizeChange(400, 1250); state.flush();
    assert.equal(state.calls.length, 2);
});
test('horizontal lists preserve padding and do not register keyboard behavior', () => {
    const content = { padding: 12 }; const state = harness({ horizontal: true, contentContainerStyle: content });
    assert.equal(state.render().props.contentContainerStyle, content);
    assert.equal(Object.keys(state.listeners).length, 0);
});
test('unmount removes listeners and pending focus scroll; external handlers still run', () => {
    let focused = 0, layout = 0; const state = harness({ onFocus() { focused++; }, onLayout() { layout++; } });
    const tree = state.render(); tree.props.onFocus({}); tree.props.onLayout({});
    assert.equal(focused, 1); assert.equal(layout, 1); assert.ok(state.frames.size > 0);
    state.cleanup(); assert.equal(state.removed(), 3); assert.equal(state.frames.size, 0);
});
