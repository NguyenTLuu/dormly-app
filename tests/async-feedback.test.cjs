const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

function harness(platform = 'default') {
    const states = [];
    let cursor = 0;
    const cache = new Map();
    const theme = {
        ...tokens,
        resolveButtonColors: require('../src/theme/button-colors.ts').resolveButtonColors,
        DormlyTypography: tokens.DormlyTypographyPlatforms[platform],
    };
    const react = {
        ...React,
        useId: () => 'field-test-id',
        useState(initial) {
            const index = cursor++;
            if (!(index in states)) states[index] = initial;
            return [
                states[index],
                (value) => {
                    states[index] =
                        typeof value === 'function'
                            ? value(states[index])
                            : value;
                },
            ];
        },
    };
    const mocks = {
        react,
        'react/jsx-runtime': require('react/jsx-runtime'),
        'react-native': Object.fromEntries(
            [
                'View',
                'Text',
                'TextInput',
                'ScrollView',
                'Modal',
                'Pressable',
                'TouchableOpacity',
                'ActivityIndicator',
            ].map((name) => [name, name])
        ),
        '@expo/vector-icons': { Ionicons: 'Icon', Entypo: 'Icon' },
        '@/theme/theme': theme,
        'expo-router': { useRouter: () => ({}) },
        '@/components/layout/header/StudentRequestHeader': { __esModule: true, default: 'Header' },
        'react-native-safe-area-context': {
            useSafeAreaInsets: () => ({
                top: 24,
                bottom: 20,
                left: 0,
                right: 0,
            }),
        },
        '@/components/forms/KeyboardAwareScrollView': {
            KeyboardAwareScrollView: 'KeyboardScrollView',
        },
        'react-native-keyboard-controller': { KeyboardAvoidingView: 'KeyboardAvoidingView' },
    };
    function load(file) {
        const absolute = path.resolve(file);
        if (cache.has(absolute)) return cache.get(absolute);
        const module = { exports: {} };
        const output = ts.transpileModule(fs.readFileSync(absolute, 'utf8'), {
            compilerOptions: {
                module: ts.ModuleKind.CommonJS,
                jsx: ts.JsxEmit.ReactJSX,
                esModuleInterop: true,
            },
        }).outputText;
        new Function('require', 'module', 'exports', output)(
            (name) => {
                if (name in mocks) return mocks[name]; const shellMocks = require('./helpers/header-shell-mocks.cjs')(mocks); if (name in shellMocks) return shellMocks[name];
                const target = name.startsWith('@/')
                    ? path.resolve('src', name.slice(2))
                    : path.resolve(path.dirname(absolute), name);
                const resolved = ['.tsx', '.ts']
                    .map((ext) => target + ext)
                    .find(fs.existsSync);
                assert.ok(resolved, `Unexpected import ${name}`);
                return load(resolved);
            },
            module,
            module.exports
        );
        cache.set(absolute, module.exports);
        return module.exports;
    }
    function expand(element) {
        if (!React.isValidElement(element)) return element;
        if (typeof element.type === 'function')
            return expand(element.type(element.props));
        return React.cloneElement(
            element,
            {},
            ...React.Children.toArray(element.props.children).map(expand)
        );
    }
    return {
        load,
        theme,
        render(Component, props) {
            cursor = 0;
            return expand(React.createElement(Component, props));
        },
    };
}
function nodes(tree) {
    return React.isValidElement(tree)
        ? [tree, ...React.Children.toArray(tree.props.children).flatMap(nodes)]
        : [];
}
function style(value) {
    return Object.assign({}, ...[value].flat(Infinity).filter(Boolean));
}
function textNodes(tree) {
    return nodes(tree).filter((node) => node.type === 'Text');
}
const root = 'src/components/';

test('explicit query states distinguish loading, successful empty, no-match and missing/restricted data', () => {
    const h = harness();
    const Async = h.load(root + 'feedback/AsyncState.tsx').default;
    for (const kind of [
        'loading',
        'empty',
        'no-match',
        'error',
        'refresh-error',
        'stale',
        'unavailable',
        'forbidden',
        'not-found',
    ]) {
        const title = `${kind}: Nguyễn Thị Ánh — thông báo dài`;
        const message = 'Original supplied message';
        const tree = h.render(Async, { kind, title, message });
        assert.equal(
            nodes(tree).some((node) => node.type === 'ActivityIndicator'),
            kind === 'loading'
        );
        assert.ok(
            textNodes(tree).some((node) => node.props.children === title)
        );
        assert.ok(
            textNodes(tree).some((node) => node.props.children === message)
        );
        assert.equal(
            nodes(tree).some((node) => node.type === 'Pressable'),
            false,
            'no invented recovery action'
        );
        assert.equal(
            textNodes(tree).some(
                (node) =>
                    node.props.children === '0' ||
                    node.props.children === 'Missing'
            ),
            false
        );
        assert.ok(
            textNodes(tree).every(
                (node) =>
                    node.props.numberOfLines === undefined &&
                    node.props.allowFontScaling !== false
            )
        );
    }
});

test('Retry and Clear run only on explicit press, preserve callback identity and forward action locks', () => {
    const h = harness();
    const Async = h.load(root + 'feedback/AsyncState.tsx').default;
    let calls = 0;
    const onPress = () => calls++;
    for (const kind of ['error', 'no-match']) {
        const props = {
            kind,
            title: 'Supplied title',
            action: {
                label:
                    kind === 'error'
                        ? 'Retry record read'
                        : 'Clear current query',
                onPress,
            },
        };
        const tree = h.render(Async, props);
        h.render(Async, props);
        assert.equal(calls, kind === 'error' ? 0 : 1);
        const action = nodes(tree).find((node) => node.type === 'Pressable');
        assert.equal(action.props.onPress, onPress);
        assert.equal(action.props.accessibilityLabel, props.action.label);
        assert.equal(
            style(action.props.style).minHeight,
            40
        );
        action.props.onPress();
    }
    assert.equal(calls, 2);
    for (const lock of [{ disabled: true }, { busy: true }]) {
        const tree = h.render(Async, {
            kind: 'error',
            title: 'Failed read',
            action: { label: 'Retry', onPress, ...lock },
        });
        const action = nodes(tree).find((node) => node.type === 'Pressable');
        assert.equal(action.props.disabled, true);
        assert.equal(action.props.accessibilityState.busy, Boolean(lock.busy));
    }
});

test('stale/failed-refresh presentation cannot invent freshness, timestamps or zero from missing data', () => {
    const h = harness();
    const Async = h.load(root + 'feedback/AsyncState.tsx').default;
    for (const kind of ['stale', 'refresh-error']) {
        const tree = h.render(Async, {
            kind,
            title: 'Earlier content remains available',
            message: 'Caller supplies freshness context',
        });
        assert.equal(
            style(tree.props.style).backgroundColor,
            tokens.DormlyColors.status.warning
        );
        assert.deepEqual(
            textNodes(tree).map((node) => node.props.children),
            [
                'Earlier content remains available',
                'Caller supplies freshness context',
            ]
        );
    }
    const zero = h.render(Async, {
        kind: 'empty',
        title: 'Confirmed empty result',
        message: '0 records loaded successfully',
    });
    assert.equal(
        textNodes(zero)[1].props.children,
        '0 records loaded successfully'
    );
    const unknown = h.render(Async, {
        kind: 'unavailable',
        title: 'Value unavailable',
    });
    assert.equal(textNodes(unknown).length, 1);
});

test('operation pending/success/conflict/partial/uncertain messages stay caller-owned and persistent', () => {
    const h = harness();
    const { OperationFeedback } = h.load(root + 'feedback/AsyncState.tsx');
    let calls = 0;
    for (const state of [
        'pending',
        'success',
        'error',
        'validation-error',
        'conflict',
        'partial',
        'uncertain',
    ]) {
        const props = {
            state,
            title: 'Actual result supplied by feature',
            message: 'Do not repeat the command automatically',
            action: { label: 'Inspect result', onPress: () => calls++ },
        };
        const tree = h.render(OperationFeedback, props);
        h.render(OperationFeedback, props);
        assert.equal(calls, 0, 'no auto-submit, retry or success side effect');
        assert.equal(
            nodes(tree).some((node) => node.type === 'ActivityIndicator'),
            state === 'pending'
        );
        assert.equal(
            nodes(tree).find((node) => node.type === 'Pressable').props
                .disabled,
            false,
            'pending message does not impose a Cancel/Inspect policy'
        );
        assert.equal(textNodes(tree)[0].props.children, props.title);
        assert.equal(textNodes(tree)[1].props.children, props.message);
        if (['partial', 'uncertain', 'conflict'].includes(state))
            assert.equal(
                style(tree.props.style).backgroundColor,
                tokens.DormlyColors.status.warning
            );
    }
});

test('announcements are opt-in, do not steal focus and keep decorative indicators out of labels', () => {
    const h = harness();
    const Async = h.load(root + 'feedback/AsyncState.tsx').default;
    const quiet = h.render(Async, { kind: 'error', title: 'Read failed' });
    assert.ok(
        nodes(quiet).some(
            (node) => node.props.accessibilityLiveRegion === 'none'
        )
    );
    assert.equal(
        nodes(quiet).some((node) => node.props.accessibilityRole === 'alert'),
        false
    );
    const announced = h.render(Async, {
        kind: 'loading',
        title: 'Loading read',
        announcement: 'polite',
    });
    const message = nodes(announced).find(
        (node) => node.props.accessibilityRole === 'alert'
    );
    assert.equal(message.props.accessibilityLiveRegion, 'polite');
    assert.equal(message.props.accessibilityState.busy, true);
    assert.equal(
        nodes(announced).find((node) => node.type === 'ActivityIndicator').props
            .accessible,
        false
    );
    assert.equal(
        nodes(announced).some((node) => node.props.autoFocus),
        false
    );
});

test('native props/layout overrides are preserved without a fixed-height feedback shell', () => {
    const h = harness('ios');
    const Async = h.load(root + 'feedback/AsyncState.tsx').default;
    const onLayout = () => {};
    const tree = h.render(Async, {
        kind: 'empty',
        title: 'No records',
        testID: 'feedback',
        className: 'mx-4',
        onLayout,
        style: { marginTop: 24 },
    });
    assert.equal(tree.props.testID, 'feedback');
    assert.equal(tree.props.className, 'mx-4');
    assert.equal(tree.props.onLayout, onLayout);
    assert.equal(style(tree.props.style).marginTop, 24);
    assert.equal(style(tree.props.style).height, undefined);
    assert.equal(
        style(textNodes(tree)[0].props.style).fontSize,
        h.theme.DormlyTypography.section.fontSize
    );
});

test('HomeQueryFeedback legacy and Everyday keep error-only Retry and scoped callback timing', () => {
    for (const variant of ['legacy', 'everyday']) {
        const h = harness();
        const Home = h.load(
            'src/features/dashboard/components/HomeQueryFeedback.tsx'
        ).default;
        let retries = 0;
        const loading = h.render(Home, {
            variant,
            error: false,
            label: 'ticket status',
            retry: () => retries++,
        });
        assert.equal(
            nodes(loading).some((node) => node.type === 'ActivityIndicator'),
            true
        );
        assert.equal(
            nodes(loading).some(
                (node) =>
                    node.type === 'Pressable' ||
                    node.type === 'TouchableOpacity'
            ),
            false
        );
        const error = h.render(Home, {
            variant,
            error: true,
            label: 'ticket status',
            retry: () => retries++,
        });
        const action = nodes(error).find(
            (node) => node.type === 'Pressable' && node.props.onPress
        );
        assert.equal(action.props.accessibilityLabel, 'Retry ticket status');
        assert.equal(retries, 0);
        action.props.onPress();
        assert.equal(retries, 1);
    }
});

test('ManagementQueryState keeps loading-before-error precedence, null success and caller Retry', () => {
    for (const variant of ['legacy', 'everyday']) {
        const h = harness();
        const { ManagementQueryState } = h.load(
            root + 'forms/ManagementFormControls.tsx'
        );
        let retries = 0;
        const loading = h.render(ManagementQueryState, {
            variant,
            loading: true,
            error: true,
            retry: () => retries++,
        });
        assert.equal(
            nodes(loading).some((node) => node.type === 'ActivityIndicator'),
            true
        );
        assert.equal(
            nodes(loading).some(
                (node) =>
                    node.type === 'Pressable' ||
                    node.type === 'TouchableOpacity'
            ),
            false
        );
        assert.equal(
            h.render(ManagementQueryState, {
                variant,
                loading: false,
                error: false,
                retry: () => retries++,
            }),
            null
        );
        const error = h.render(ManagementQueryState, {
            variant,
            loading: false,
            error: true,
            retry: () => retries++,
        });
        nodes(error)
            .find(
                (node) =>
                    node.type ===
                    (variant === 'legacy' ? 'TouchableOpacity' : 'Pressable')
            )
            .props.onPress();
        assert.equal(retries, 1);
    }
});

test('Service/Ticket/Invoice adapters keep legacy callbacks and require explicit Everyday display states', () => {
    const cases = [
        ['src/features/account/components/ServicePage.tsx', 'ServiceState', 'retry'],
        ['src/features/tickets/components/TicketFeedback.tsx', 'default', 'onRetry'],
        ['src/features/invoices/components/invoices/InvoiceUi.tsx', 'InvoiceState', 'onRetry'],
    ];
    for (const [path, exported, prop] of cases) {
        const h = harness();
        const Component = h.load(path)[exported];
        let calls = 0;
        const callback = () => calls++;
        const legacy = h.render(Component, {
            title: 'Original title',
            message: 'Original message',
            [prop]: callback,
        });
        const retryAction = nodes(legacy).find((node) =>
            (node.type === 'TouchableOpacity' || node.type === 'Pressable') &&
            node.props.onPress === callback
        );
        assert.ok(retryAction);
        retryAction.props.onPress();
        assert.equal(calls, 1);
        const modern = h.render(Component, {
            variant: 'everyday',
            kind: 'no-match',
            title: 'Filtered result',
            message: 'Query remains visible',
            actionLabel: 'Clear current query',
            [prop]: callback,
        });
        const action = nodes(modern).find((node) => node.type === 'Pressable');
        assert.equal(action.props.accessibilityLabel, 'Clear current query');
        assert.equal(action.props.onPress, callback);
        assert.equal(calls, 1);
        action.props.onPress();
        assert.equal(calls, 2);
        const noAction = h.render(Component, {
            variant: 'everyday',
            kind: 'forbidden',
            title: 'Restricted',
            message: 'No restricted data',
        });
        assert.equal(
            nodes(noAction).some((node) => node.type === 'Pressable'),
            false
        );
    }
});

test('fixture keeps shell/draft outside state presentation across loading, error and uncertain outcomes', () => {
    const h = harness();
    const Fixture = h.load(
        root + '__fixtures__/AsyncFeedbackShowcase.tsx'
    ).default;
    let tree = h.render(Fixture, {});
    nodes(tree)
        .find((node) => node.type === 'TextInput')
        .props.onChangeText('Unsaved reason and current search');
    nodes(tree)
        .find(
            (node) =>
                node.props.accessibilityRole === 'tab' &&
                node.props.accessibilityLabel === 'error'
        )
        .props.onPress();
    tree = h.render(Fixture, {});
    assert.equal(
        nodes(tree).find((node) => node.type === 'TextInput').props.value,
        'Unsaved reason and current search'
    );
    const uncertain = nodes(tree).find(
        (node) =>
            node.props.accessibilityRole === 'tab' &&
            node.props.accessibilityLabel === 'uncertain'
    );
    uncertain.props.onPress();
    tree = h.render(Fixture, {});
    assert.equal(
        nodes(tree).find((node) => node.type === 'TextInput').props.value,
        'Unsaved reason and current search'
    );
    assert.ok(
        textNodes(tree).some(
            (node) => node.props.children === 'I07 preview — persistent shell'
        )
    );
    assert.equal(
        nodes(tree).find(
            (node) =>
                node.props.accessibilityLabel === 'Preview recovery callback'
        ).props.disabled,
        false
    );
    assert.ok(
        textNodes(tree).some(
            (node) => node.props.children === 'Preview operation: uncertain'
        )
    );
});
