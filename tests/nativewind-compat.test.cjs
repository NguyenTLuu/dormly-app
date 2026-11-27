const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, mocks) {
    const module = { exports: {} };
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            jsx: ts.JsxEmit.ReactJSX,
        },
    }).outputText;
    vm.runInNewContext(code, {
        module,
        exports: module.exports,
        process: { env: { NODE_ENV: 'development' } },
        require(name) {
            assert.ok(name in mocks, `Unexpected import: ${name}`);
            return mocks[name];
        },
    });
    return module.exports;
}

test('NativeWind startup never reads the deprecated ImageBackground getter; legacy interop registers on use', () => {
    let reads = 0;
    const registrations = new Map();
    const api = {
        interopComponents: registrations,
        cssInterop: (type) => registrations.set(type, { type }),
        remapProps: (type, mapping) =>
            registrations.set(type, { type, mapping }),
    };
    const native = new Proxy(
        {},
        {
            get(_, name) {
                if (name === 'ImageBackground') {
                    reads++;
                    throw Error('Deprecated getter');
                }
                return name;
            },
        }
    );
    load('node_modules/react-native-css-interop/dist/runtime/components.js', {
        'react-native': native,
        './api': api,
        'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    });
    assert.equal(reads, 0);
    const { default: wrapJSX } = load(
        'node_modules/react-native-css-interop/dist/runtime/wrap-jsx.js',
        {
            './api': api,
            './components': {},
            './third-party-libs/react-native-safe-area-context': {
                maybeHijackSafeAreaProvider: (type) => type,
            },
        }
    );
    const jsx = wrapJSX((type, props) => ({ type, props }));
    const style = ({ pressed }) => ({
        width: '31%',
        alignItems: 'center',
        backgroundColor: pressed ? 'pressed' : 'normal',
    });
    const button = jsx('Pressable', { cssInterop: false, style });
    assert.equal(button.type, 'Pressable');
    assert.equal(button.props.style, style);
    assert.equal(
        button.props.style({ pressed: true }).backgroundColor,
        'pressed'
    );
    assert.notEqual(jsx('Pressable', {}).type, 'Pressable');
    class ImageBackground {}
    assert.equal(
        jsx(ImageBackground, {}).type,
        registrations.get(ImageBackground)
    );
    assert.equal(
        registrations.get(ImageBackground).mapping.imageClassName,
        'imageStyle'
    );
});

test('NativeWind and toast animation dependencies remain on web only in both shipped source and runtime', () => {
    const paths = [
        'react-native-css-interop/src/runtime/native/render-component.tsx',
        'react-native-css-interop/dist/runtime/native/render-component.js',
        ...['src', 'lib/module'].flatMap((prefix) =>
            ['use-toast-animations', 'use-toast-position', 'gestures'].map(
                (name) =>
                    `sonner-native/${prefix}/${name}.${prefix === 'src' ? (name === 'gestures' ? 'tsx' : 'ts') : 'js'}`
            )
        ),
    ];
    let calls = 0;
    for (const file of paths) {
        const ast = ts.createSourceFile(
            file,
            fs.readFileSync(`node_modules/${file}`, 'utf8'),
            ts.ScriptTarget.Latest,
            true,
            ts.ScriptKind.TSX
        );
        function visit(node) {
            if (
                ts.isCallExpression(node) &&
                ['useAnimatedStyle', 'useDerivedValue'].includes(
                    node.expression.getText(ast)
                )
            ) {
                const dependency = node.arguments[1];
                assert.ok(dependency, file);
                const expression = dependency.getText(ast);
                const variables = {};
                function collect(child) {
                    if (ts.isIdentifier(child)) variables[child.text] = 1;
                    ts.forEachChild(child, collect);
                }
                collect(dependency);
                for (const os of ['android', 'ios', 'web']) {
                    const platform = { OS: os };
                    const value = vm.runInNewContext(expression, {
                        ...variables,
                        Platform: platform,
                        react_native_1: { Platform: platform },
                        undefined,
                    });
                    if (os === 'web') assert.ok(Array.isArray(value), file);
                    else assert.equal(value, undefined, file);
                }
                calls++;
            }
            ts.forEachChild(node, visit);
        }
        visit(ast);
    }
    assert.equal(calls, 12);
});
