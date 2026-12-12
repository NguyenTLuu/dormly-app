const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const jsx = require('react/jsx-runtime');

function render(props = {}, ref = null, platform = 'android') {
    const interop = [];
    const module = { exports: {} };
    const react = { forwardRef: fn => fn, useCallback: fn => fn };
    const source = ts.transpileModule(fs.readFileSync('src/components/forms/KeyboardAwareScrollView.tsx', 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    vm.runInNewContext(source, { module, exports: module.exports, require(name) {
        if (name === 'react') return react;
        if (name === 'react/jsx-runtime') return jsx;
        if (name === 'nativewind') return { cssInterop: (...args) => interop.push(args) };
        if (name === 'react-native') return { Platform: { OS: platform }, ScrollView: 'NativeScrollView' };
        if (name === 'react-native-keyboard-controller') return { KeyboardAwareScrollView: 'ControllerScrollView' };
        throw Error(name);
    } });
    return { tree: module.exports.KeyboardAwareScrollView(props, ref), interop };
}

test('native form delegates keyboard ownership and preserves existing padding and handlers', () => {
    const padding = { paddingBottom: 72, flexGrow: 1 };
    const events = Object.fromEntries(['onFocus', 'onBlur', 'onLayout', 'onContentSizeChange', 'onScroll'].map(name => [name, () => name]));
    const { tree, interop } = render({ contentContainerStyle: padding, ...events, children: 'form', className: 'flex-1' });
    assert.equal(tree.type, 'ControllerScrollView');
    assert.equal(tree.props.contentContainerStyle, padding, 'no second keyboard-height padding calculation');
    assert.equal(tree.props.bottomOffset, 24);
    assert.equal(tree.props.mode, 'insets');
    assert.equal(tree.props.automaticallyAdjustKeyboardInsets, false);
    assert.equal(tree.props.keyboardShouldPersistTaps, 'handled');
    assert.equal(tree.props.keyboardDismissMode, 'on-drag');
    for (const [name, fn] of Object.entries(events)) assert.equal(tree.props[name], fn);
    assert.equal(tree.props.children, 'form');
    assert.equal(interop[0][0], 'ControllerScrollView');
    assert.equal(interop[0][1].className, 'style');
});

test('controller ref remains compatible with object and callback ScrollView refs', () => {
    const node = { scrollTo() {}, assureFocusedInputVisible() {} };
    const ref = { current: null };
    const a = render({}, ref).tree; a.props.ref(node); assert.equal(ref.current, node);
    a.props.ref(null); assert.equal(ref.current, null);
    const calls = [];
    const b = render({}, value => calls.push(value)).tree; b.props.ref(node); b.props.ref(null);
    assert.deepEqual(calls, [node, null]);
});

test('horizontal lists and web keep ordinary scrolling without controller-only props', () => {
    for (const [props, platform] of [[{ horizontal: true }, 'android'], [{}, 'web']]) {
        const ref = { current: null }, content = { padding: 12 }, style = { maxHeight: 190 };
        const { tree } = render({ ...props, style, contentContainerStyle: content, enabled: false }, ref, platform);
        assert.equal(tree.type, 'NativeScrollView');
        assert.equal(tree.props.ref, ref);
        assert.equal(tree.props.contentContainerStyle, content);
        assert.equal(tree.props.bottomOffset, undefined);
        assert.equal(tree.props.enabled, undefined);
        if (props.horizontal) assert.equal(tree.props.style, style);
    }
});

test('native callers keep refresh, virtualization, scroll policy and keyboard overrides', () => {
    const refresh = {}, content = {}, component = () => null;
    const { tree } = render({ refreshControl: refresh, contentContainerStyle: content, nestedScrollEnabled: true,
        scrollEventThrottle: 32, bottomOffset: 40, enabled: false, mode: 'layout', extraKeyboardSpace: 12,
        keyboardDismissMode: 'none', keyboardShouldPersistTaps: 'always', ScrollViewComponent: component,
        disableScrollOnKeyboardHide: true, automaticallyAdjustKeyboardInsets: true });
    assert.equal(tree.props.refreshControl, refresh);
    assert.equal(tree.props.contentContainerStyle, content);
    assert.equal(tree.props.nestedScrollEnabled, true);
    assert.equal(tree.props.scrollEventThrottle, 32);
    assert.equal(tree.props.bottomOffset, 40);
    assert.equal(tree.props.enabled, false);
    assert.equal(tree.props.mode, 'layout');
    assert.equal(tree.props.extraKeyboardSpace, 12);
    assert.equal(tree.props.keyboardDismissMode, 'none');
    assert.equal(tree.props.keyboardShouldPersistTaps, 'always');
    assert.equal(tree.props.ScrollViewComponent, component);
    assert.equal(tree.props.disableScrollOnKeyboardHide, true);
    assert.equal(tree.props.automaticallyAdjustKeyboardInsets, false, 'controller remains the only inset owner');
});
