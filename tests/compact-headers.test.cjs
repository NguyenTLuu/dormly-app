const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

function compile(file, mocks = {}) {
    const module = { exports: {} };
    const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            jsx: ts.JsxEmit.ReactJSX,
            esModuleInterop: true,
        },
    }).outputText;
    vm.runInNewContext(source, {
        module,
        exports: module.exports,
        require(name) {
            if (name in mocks) return mocks[name];
            if (name === './useDormlyHeaderMotion')
                return compile('src/components/layout/header/useDormlyHeaderMotion.ts', mocks);
            if (name === 'react/jsx-runtime') return require(name);
            throw Error(`Unexpected import ${name} in ${file}`);
        },
    });
    return module.exports;
}
const policy = compile('src/components/layout/header/header-collapse.ts');
const cell = (initial) => {
    let value = initial;
    return {
        get: () => value,
        set: (next) => {
            value = typeof next === 'function' ? next(value) : next;
        },
    };
};
function context() {
    const fixed = {},
        body = {};
    let header = [80, 148],
        controls = [0, 0];
    const ctx = {
        compact: false,
        filtersOpen: false,
        scrollY: cell(0),
        chromeMinimum: cell(80),
        distance: cell(68),
        bodyLoss: cell(0),
        refreshAllowed: cell(true),
    };
    ctx.progress = {
        get: () =>
            policy.collapseProgress(ctx.scrollY.get(), ctx.distance.get()),
    };
    const publish = () => {
        ctx.geometry = policy.headerGeometry(
            ...header,
            Object.values(fixed).reduce((a, b) => a + b, 0),
            ...controls
        );
        ctx.chromeMinimum.set(ctx.geometry.minimum);
        ctx.distance.set(ctx.geometry.distance);
    };
    ctx.setHeaderRange = (a, b) => {
        header = [a, b];
        publish();
    };
    ctx.setControlsRange = (a, b) => {
        controls = [a, b];
        publish();
    };
    ctx.setFixedHeight = (id, value) => {
        fixed[id] = value;
        publish();
    };
    ctx.setBodyLoss = (id, value) => {
        body[id] = value;
        ctx.bodyLoss.set(Object.values(body).reduce((a, b) => a + b, 0));
    };
    ctx.setFiltersOpen = (value) => {
        ctx.filtersOpen = value;
    };
    publish();
    return ctx;
}
function nodes(node) {
    if (Array.isArray(node)) return node.flatMap(nodes);
    return React.isValidElement(node)
        ? [node, ...nodes(node.props.children)]
        : [];
}
const style = (value) =>
    Object.assign({}, ...[value].flat(Infinity).filter(Boolean));
function runtime(
    ctx = context(),
    reduced = false,
    dimensions = { width: 390, height: 844, fontScale: 1 }
) {
    let cursor = 0,
        stateWrites = 0,
        bridgeCalls = 0;
    const slots = [],
        effects = [],
        reactions = [];
    const take = (init) => {
        const i = cursor++;
        if (!(i in slots)) slots[i] = init();
        return slots[i];
    };
    const react = {
        ...React,
        forwardRef: (fn) => fn,
        createContext: () => ({ Provider: 'Provider' }),
        useContext: () => ctx,
        useId: () => 'header-id',
        useMemo: (fn) => fn(),
        useCallback: (fn) => fn,
        useMemo: (fn) => fn(),
        useState(initial) {
            const slot = take(() => ({
                value: typeof initial === 'function' ? initial() : initial,
            }));
            return [
                slot.value,
                (next) => {
                    const value =
                        typeof next === 'function' ? next(slot.value) : next;
                    if (!Object.is(value, slot.value)) stateWrites++;
                    slot.value = value;
                },
            ];
        },
        useRef: (initial) => take(() => ({ current: initial })),
        useEffect(fn, deps) {
            const entry = take(() => ({ deps: undefined, cleanup: undefined }));
            if (
                !entry.deps ||
                deps.some((value, i) => !Object.is(value, entry.deps[i]))
            ) {
                entry.deps = deps;
                effects.push(() => {
                    entry.cleanup?.();
                    entry.cleanup = fn();
                });
            }
        },
    };
    const animated = {
        __esModule: true,
        default: {
            View: 'AnimatedView',
            Text: 'AnimatedText',
            ScrollView: 'ScrollView',
            FlatList: 'FlatList',
            createAnimatedComponent: () => 'KeyboardScroll',
        },
        useSharedValue: (value) => take(() => cell(value)),
        useDerivedValue(fn) {
            const value = take(() => ({ get: fn }));
            value.get = fn;
            return value;
        },
        useAnimatedReaction(prepare, reactFn, dependencies) {
            assert.equal(
                dependencies,
                undefined,
                'native Reanimated reactions must use inferred worklet dependencies'
            );
            const slot = take(() => ({
                previous: prepare(),
                prepare,
                reactFn,
            }));
            slot.prepare = prepare;
            slot.reactFn = reactFn;
            if (!reactions.includes(slot)) reactions.push(slot);
        },
        useAnimatedScrollHandler: (handlers) => handlers,
        useAnimatedStyle: (fn) =>
            new Proxy(
                {},
                {
                    get: (_target, key) => fn()[key],
                    ownKeys: () => Object.keys(fn()),
                    getOwnPropertyDescriptor: () => ({
                        enumerable: true,
                        configurable: true,
                    }),
                }
            ),
        useReducedMotion: () => reduced,
        interpolate: (value, input, output) =>
            output[0] +
            (output[1] - output[0]) *
                Math.min(
                    1,
                    Math.max(0, (value - input[0]) / (input[1] - input[0]))
                ),
    };
    const native = {
        ...Object.fromEntries(
            [
                'View',
                'Text',
                'TouchableOpacity',
                'Pressable',
                'ScrollView',
                'ActivityIndicator',
            ].map((name) => [name, name])
        ),
        StatusBar: { setBarStyle() {} },
        StyleSheet: { create: (value) => value, absoluteFill: {} },
        useWindowDimensions: () => dimensions,
    };
    const mocks = {
        react,
        'react-native': native,
        'react-native-reanimated': animated,
        'react-native-worklets': {
            scheduleOnRN: (fn, ...args) => {
                bridgeCalls++;
                fn(...args);
            },
        },
        nativewind: { cssInterop() {} },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        '@/theme/theme': {
            ...tokens,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@/components/layout/header/header-collapse': policy,
        './ScrollHeaderScope': {
            useScrollHeader: () => ctx,
            useHeaderPartKey: () => 'filter',
        },
        '@/components/forms/KeyboardAwareScrollView': {
            KeyboardAwareScrollView: 'KeyboardHost',
        },
        './ScrollHeaderControls': { __esModule: true, default: 'Controls' },
        'react-native-safe-area-context': {
            useSafeAreaInsets: () => ({ top: 24 }),
        },
        'expo-router': { useFocusEffect() {} },
        'expo-linear-gradient': { LinearGradient: 'ShadowGradient' },
        'react-native-svg': {
            __esModule: true,
            default: 'Svg',
            ...Object.fromEntries(
                ['Defs', 'LinearGradient', 'Path', 'Rect', 'Stop'].map(
                    (name) => [name, name]
                )
            ),
        },
    };
    return {
        ctx,
        mocks,
        load: (file) => compile(file, mocks),
        render(fn, props = {}, ref) {
            cursor = 0;
            const result = fn(props, ref);
            while (effects.length) effects.shift()();
            return result;
        },
        flushUI() {
            for (const r of reactions) {
                const next = r.prepare();
                if (!Object.is(next, r.previous)) {
                    const previous = r.previous;
                    r.previous = next;
                    r.reactFn(next, previous);
                }
            }
        },
        get stateWrites() {
            return stateWrites;
        },
        get bridgeCalls() {
            return bridgeCalls;
        },
    };
}
const event = (y) => ({
    contentOffset: { y },
    contentSize: { height: 1000 },
    layoutMeasurement: { height: 400 },
});
const host = (tree) =>
    nodes(tree).find((node) =>
        ['ScrollView', 'KeyboardScroll', 'FlatList'].includes(node.type)
    );

test('progress clamps negative, empty, nonfinite and arbitrarily long offsets', () => {
    for (const y of [-100, 0, NaN, Infinity])
        assert.equal(policy.collapseProgress(y, 80), 0);
    assert.equal(policy.collapseProgress(20, 80), 0.25);
    assert.equal(policy.collapseProgress(1000, 80), 1);
    assert.equal(policy.collapseProgress(40, 0), 0);
});

test('slow, momentum and rapid reversed scrolling change progress immediately without RN updates', () => {
    const r = runtime(),
        component = r.load(
            'src/components/layout/header/HeaderScrollView.tsx'
        ).HeaderScrollView;
    const scroll = host(r.render(component));
    for (const y of [10, 20, 50, 100, 40, 3, -20]) {
        scroll.props.onScroll.onScroll(event(y));
        assert.equal(
            r.ctx.progress.get(),
            policy.collapseProgress(Math.max(0, y), 68)
        );
    }
    assert.equal(r.stateWrites, 0);
    assert.equal(r.bridgeCalls, 0);
});

test('overlay spacer exactly tracks chrome loss while viewport geometry stays fixed', () => {
    const r = runtime();
    r.ctx.setFixedHeight('tabs', 64);
    r.ctx.setControlsRange(56, 256);
    const tree = r.render(
        r.load('src/components/layout/header/HeaderScrollView.tsx').HeaderScrollView,
        { children: React.createElement('Record') }
    );
    const scroll = host(tree),
        spacer = React.Children.toArray(scroll.props.children)[0];
    const minimum = r.ctx.geometry.minimum,
        distance = r.ctx.geometry.distance;
    for (const y of [
        0,
        distance * 0.25,
        distance * 0.8,
        distance,
        distance + 50,
    ]) {
        scroll.props.onScroll.onScroll(event(y));
        assert.equal(style(tree.props.style).marginTop, minimum);
        assert.equal(style(spacer.props.style).height, distance);
        const firstRecord = minimum + distance - y;
        const chromeBottom = minimum + distance * (1 - r.ctx.progress.get());
        assert.ok(
            Math.abs(firstRecord - chromeBottom - Math.min(0, distance - y)) <
                0.001
        );
    }
});

test('native sticky indices account for one measured spacer and preserve current row identity', () => {
    const r = runtime(),
        row = React.createElement('View', { nativeID: 'refresh-row' });
    const tree = r.render(
        r.load('src/components/layout/header/HeaderScrollView.tsx').HeaderScrollView,
        {
            stickyHeaderIndices: [1],
            children: [React.createElement('View', { key: 'search' }), row],
        }
    );
    const scroll = host(tree);
    assert.deepEqual(Array.from(scroll.props.stickyHeaderIndices), [2]);
    assert.equal(
        React.Children.toArray(scroll.props.children)[2].props.nativeID,
        'refresh-row'
    );
});

test('refresh requires a gesture starting at the expanded top; expansion overscroll cannot fetch', () => {
    const r = runtime();
    let calls = 0;
    const original = React.createElement('Refresh', {
        refreshing: false,
        colors: ['blue'],
        onRefresh: () => calls++,
    });
    const scroll = host(
        r.render(
            r.load('src/components/layout/header/HeaderScrollView.tsx').HeaderScrollView,
            { refreshControl: original }
        )
    );
    scroll.props.onScroll.onScroll(event(40));
    scroll.props.onScroll.onBeginDrag(event(40));
    scroll.props.onScroll.onScroll(event(-80));
    scroll.props.refreshControl.props.onRefresh();
    assert.equal(calls, 0);
    scroll.props.onScroll.onBeginDrag(event(0));
    scroll.props.refreshControl.props.onRefresh();
    assert.equal(calls, 1);
    assert.equal(scroll.props.refreshControl.props.refreshing, false);
    assert.equal(
        scroll.props.refreshControl.props.colors,
        original.props.colors
    );
});

test('short/empty lists and negative bounce do not force a snap or manufacture progress', () => {
    const r = runtime(),
        scroll = host(
            r.render(
                r.load('src/components/layout/header/HeaderScrollView.tsx').HeaderScrollView
            )
        );
    scroll.props.onScroll.onScroll(event(0));
    assert.equal(r.ctx.progress.get(), 0);
    scroll.props.onScroll.onScroll(event(12));
    assert.ok(r.ctx.progress.get() > 0 && r.ctx.progress.get() < 1);
    scroll.props.onScroll.onScroll(event(0));
    assert.equal(r.ctx.progress.get(), 0);
});

test('FlatList keeps data, renderers, custom scroll host and both existing list slots', () => {
    const r = runtime(),
        data = [{ id: 'one' }],
        renderItem = () => null,
        renderScrollComponent = () => null;
    const head = React.createElement('ExistingHead'),
        foot = React.createElement('ExistingFoot');
    const tree = r.render(
        r.load('src/components/layout/header/HeaderScrollView.tsx').HeaderFlatList,
        {
            data,
            renderItem,
            renderScrollComponent,
            ListHeaderComponent: head,
            ListFooterComponent: foot,
        }
    );
    const scroll = host(tree);
    assert.equal(scroll.props.data, data);
    assert.equal(scroll.props.renderItem, renderItem);
    assert.equal(scroll.props.renderScrollComponent, renderScrollComponent);
    assert.ok(nodes(scroll.props.ListHeaderComponent).includes(head));
    assert.ok(nodes(scroll.props.ListFooterComponent).includes(foot));
});

test('default title, subtitle and SVG wave remain mounted at every intermediate progress', () => {
    const r = runtime(),
        Header = r.load('src/components/layout/header/DormlyHeader.tsx').default;
    const tree = r.render(Header, {
        title: 'Residents',
        subtitle: 'Manage accounts',
    });
    const title = nodes(tree).find(
        (node) => node.props.accessibilityRole === 'header'
    );
    const wave = nodes(tree).find(
        (node) => node.type === 'Svg' && node.props.height === 44
    );
    const waveClip = nodes(tree).find(
        (node) =>
            Array.isArray(node.props.style) &&
            node.props.style[0]?.overflow === 'hidden' &&
            nodes(node).includes(wave)
    );
    for (const p of [0, 0.25, 0.5, 1, 0.3]) {
        r.ctx.scrollY.set(r.ctx.distance.get() * p);
        assert.equal(style(title.props.style).fontSize, 22);
        assert.equal(style(waveClip.props.style).height, 44 * (1 - p));
        assert.ok(
            nodes(tree).some(
                (node) => node.props.children === 'Manage accounts'
            )
        );
    }
    r.ctx.compact = true;
    r.ctx.scrollY.set(0);
    assert.equal(
        style(title.props.style).fontSize,
        22,
        'compatibility boolean does not drive visuals'
    );
    assert.equal(title.key, null);
});

test('multiline/accessibility text measurements update ranges independently of scroll', () => {
    const r = runtime(),
        Header = r.load('src/components/layout/header/DormlyHeader.tsx').default;
    let tree = r.render(Header, {
        title: 'Long title',
        subtitle: 'Multiline subtitle',
    });
    const measures = nodes(tree).filter(
        (node) => node.type === 'Text' && node.props.onLayout
    );
    measures[0].props.onLayout({ nativeEvent: { layout: { height: 96 } } });
    measures[1].props.onLayout({ nativeEvent: { layout: { height: 52 } } });
    measures[2].props.onLayout({ nativeEvent: { layout: { height: 80 } } });
    tree = r.render(Header, {
        title: 'Long title',
        subtitle: 'Multiline subtitle',
    });
    assert.ok(r.ctx.geometry.maximum >= 24 + 96 + 80 + 4 + 20 + 44);
    assert.ok(r.ctx.geometry.minimum >= 24 + 52 + 8);
    const writes = r.stateWrites;
    r.ctx.scrollY.set(20);
    r.ctx.scrollY.set(40);
    assert.equal(r.stateWrites, writes);
    assert.equal(
        nodes(tree).filter((node) => node.props.accessibilityRole === 'header')
            .length,
        1
    );
});

test('custom and compactContent subtrees keep mounted controls, independent measurement and accessibility gating', () => {
    const r = runtime(),
        Header = r.load('src/components/layout/header/DormlyHeader.tsx').default;
    const expanded = React.createElement('ExpandedControls'),
        compact = React.createElement('CompactControls');
    const tree = r.render(Header, {
        children: expanded,
        compactContent: compact,
    });
    assert.ok(nodes(tree).includes(expanded));
    assert.ok(nodes(tree).includes(compact));
    assert.ok(
        nodes(tree).some(
            (node) => node.props.accessibilityElementsHidden === true
        )
    );
});

test('safe area, Back and header actions are preserved while reduced motion removes decorative fading', () => {
    const r = runtime(context(), true),
        Header = r.load('src/components/layout/header/DormlyHeader.tsx').default;
    let backs = 0;
    const action = React.createElement('NewAction');
    const tree = r.render(Header, {
        title: 'Residents',
        onBack: () => backs++,
        rightAction: action,
    });
    assert.ok(nodes(tree).includes(action));
    nodes(tree)
        .find((node) => node.props.accessibilityLabel === 'Go back')
        .props.onPress();
    assert.equal(backs, 1);
    assert.ok(nodes(tree).some((node) => node.props.style?.paddingTop === 24));
    r.ctx.scrollY.set(r.ctx.distance.get() * 0.5);
    const wave = nodes(tree).find(
        (node) => node.type === 'Svg' && node.props.height === 44
    );
    const clip = nodes(tree).find(
        (node) =>
            Array.isArray(node.props.style) &&
            node.props.style[0]?.overflow === 'hidden' &&
            nodes(node).includes(wave)
    );
    assert.equal(style(clip.props.style).opacity, 1);
});

test('inline filter shrink is continuously compensated so native content extent cannot clamp the offset', () => {
    const r = runtime(),
        Filter = r.load('src/components/layout/header/ScrollHeaderFilters.tsx').default;
    const child = React.createElement('ControlledFilter', { value: 'ACTIVE' });
    let tree = r.render(Filter, { children: child });
    nodes(tree)
        .find((node) => node.type === 'View' && node.props.onLayout)
        .props.onLayout({ nativeEvent: { layout: { height: 200 } } });
    tree = r.render(Filter, { children: child });
    for (const p of [0, 0.25, 0.7, 1]) {
        r.ctx.scrollY.set(r.ctx.distance.get() * p);
        assert.ok(
            Math.abs(
                style(tree.props.style).height + r.ctx.bodyLoss.get() * p - 200
            ) < 0.001
        );
        assert.ok(nodes(tree).includes(child));
    }
});

test('scope-local geometry never leaks between mounted screens', () => {
    const first = context(),
        second = context();
    first.scrollY.set(100);
    first.setControlsRange(56, 256);
    assert.ok(first.progress.get() > 0);
    assert.equal(second.progress.get(), 0);
    assert.equal(second.geometry.minimum, 80);
});

test('all header consumers explicitly place chrome beside the stable main viewport', () => {
    function files(dir) {
        return fs
            .readdirSync(dir, { withFileTypes: true })
            .flatMap((entry) =>
                entry.isDirectory()
                    ? files(path.join(dir, entry.name))
                    : [path.join(dir, entry.name)]
            );
    }
    const excluded = [
        'AdminHeader.tsx',
        'ManagerHeader.tsx',
        'StudentRequestHeader.tsx',
    ];
    let count = 0;
    for (const file of files('src').filter(
        (file) =>
            file.endsWith('.tsx') && !excluded.includes(path.basename(file))
    )) {
        const source = fs.readFileSync(file, 'utf8');
        if (
            !/<(?:DormlyHeader|ManagerHeader|AdminHeader|StudentRequestHeader)[\s>]/.test(
                source
            )
        )
            continue;
        count++;
        assert.match(source, /<HeaderChrome>/, file);
        assert.match(source, /<ScrollHeaderScope>/, file);
        assert.match(source, /<Header(?:ScrollView|FlatList)/, file);
    }
    assert.equal(count, 33, 'the remaining screens share the existing header shells');
    assert.doesNotMatch(
        fs.readFileSync('src/features/auth/components/AuthKeyboardLayout.tsx', 'utf8'),
        /DormlyHeader|HeaderChrome|ScrollHeaderScope/
    );
});

test('F01 keeps every account and auth route entry, including both password destinations', () => {
    const targets = {
        'src/app/(auth)/login.tsx': '@/features/auth/screens/LoginScreen',
        'src/app/(auth)/register.tsx': '@/features/auth/screens/RegisterScreen',
        'src/app/(auth)/forgot-pass.tsx': '@/features/auth/screens/ForgotPasswordScreen',
        'src/app/student/(tabs)/profile.tsx': '@/features/account/screens/StudentProfileScreen',
        'src/app/student-profile-details/academic.tsx': '@/features/account/screens/StudentAcademicScreen',
        'src/app/student-profile-details/documents.tsx': '@/features/account/screens/StudentDocumentsScreen',
        'src/app/student-profile-details/change-password.tsx': '@/features/account/screens/ChangePasswordScreen',
        'src/app/manager-settings-details/change-password.tsx': '@/features/account/screens/ChangePasswordScreen',
        'src/app/operations/(tabs)/settings.tsx': '@/features/settings/screens/OperationsSettingsScreen',
    };
    const screens = Object.fromEntries(
        [...new Set(Object.values(targets))].map((target) => [
            target,
            { __esModule: true, default: () => target },
        ])
    );
    for (const [route, target] of Object.entries(targets)) {
        assert.ok(fs.existsSync(`src/${target.slice(2)}.tsx`), target);
        assert.equal(compile(route, screens).default, screens[target].default, route);
    }
});

test('collapse path has no dynamic title keys, entering/exiting builders, per-event timing or RN scroll updates', () => {
    const header = fs.readFileSync('src/components/layout/header/DormlyHeader.tsx', 'utf8');
    assert.doesNotMatch(header, /entering=|exiting=|key=\{compact/);
    const scroll = fs.readFileSync(
        'src/components/layout/header/HeaderScrollView.tsx',
        'utf8'
    );
    assert.doesNotMatch(
        scroll,
        /scheduleOnRN|setCompact|withTiming|withSpring/
    );
    assert.doesNotMatch(
        fs.readFileSync('src/components/layout/header/HeaderMotion.tsx', 'utf8'),
        /LinearTransition|FadeIn|FadeOut/
    );
});

test('real provider bridges only compatibility boundary crossings and keeps mounted scopes isolated', () => {
    const first = runtime(),
        second = runtime();
    const a = first.render(
        first.load('src/components/layout/header/ScrollHeaderScope.tsx').ScrollHeaderScope
    ).props.value;
    const b = second.render(
        second.load('src/components/layout/header/ScrollHeaderScope.tsx').ScrollHeaderScope
    ).props.value;
    for (const y of [5, 10, 15, 20]) {
        a.scrollY.set(y);
        first.flushUI();
    }
    assert.equal(first.bridgeCalls, 0);
    a.scrollY.set(60);
    first.flushUI();
    assert.equal(first.bridgeCalls, 1);
    a.scrollY.set(65);
    first.flushUI();
    assert.equal(first.bridgeCalls, 1);
    a.scrollY.set(0);
    first.flushUI();
    assert.equal(first.bridgeCalls, 2);
    assert.equal(b.progress.get(), 0);
    assert.equal(second.bridgeCalls, 0);
});

test('measured pinned controls shrink continuously without changing minimum viewport inset', () => {
    const r = runtime(),
        Controls = r.load('src/components/layout/header/ScrollHeaderControls.tsx').default;
    const props = {
        search: React.createElement('Search'),
        filters: React.createElement('SelectedFilter', { value: 'Floor 1' }),
    };
    let tree = r.render(Controls, props);
    nodes(tree)
        .find((node) => node.type === 'ScrollView')
        .props.onContentSizeChange(300, 160);
    tree = r.render(Controls, props);
    const minimum = r.ctx.chromeMinimum.get();
    for (const p of [0, 0.2, 0.7, 1, 0.4]) {
        r.ctx.scrollY.set(r.ctx.distance.get() * p);
        assert.ok(
            Math.abs(style(tree.props.style).height - (56 + 168 * (1 - p))) <
                0.001
        );
        assert.equal(r.ctx.chromeMinimum.get(), minimum);
        assert.ok(nodes(tree).includes(props.filters));
    }
});

test('semantic custom Home header uses one title throughout collapse and preserves both actions', () => {
    const r = runtime(),
        Header = r.load('src/components/layout/header/DormlyHeader.tsx').default;
    const avatar = React.createElement('Avatar'),
        bell = React.createElement('Bell'),
        footer = React.createElement('Metadata');
    const tree = r.render(Header, {
        title: 'Student name',
        subtitle: 'Good morning',
        subtitleAboveTitle: true,
        leadingAction: avatar,
        rightAction: bell,
        expandedFooter: footer,
        titleTextStyle: { fontSize: 20, lineHeight: 28, fontWeight: '700' },
        compactTitleTextStyle: {
            fontSize: 18,
            lineHeight: 24,
            fontWeight: '700',
        },
    });
    const title = nodes(tree).find(
        (node) => node.props.accessibilityRole === 'header'
    );
    for (const p of [0, 0.25, 0.5, 0.8, 1]) {
        r.ctx.scrollY.set(r.ctx.distance.get() * p);
        assert.equal(style(title.props.style).fontSize, 20 - 2 * p);
        assert.equal(
            nodes(tree).filter(
                (node) => node.props.accessibilityRole === 'header'
            ).length,
            1
        );
        assert.ok(nodes(tree).includes(avatar));
        assert.ok(nodes(tree).includes(bell));
        assert.ok(nodes(tree).includes(footer));
    }
});

test('explicit compact filters stay open across midpoint and reset only at fully expanded geometry', () => {
    const r = runtime(),
        Scope = r.load(
            'src/components/layout/header/ScrollHeaderScope.tsx'
        ).ScrollHeaderScope;
    let state = r.render(Scope).props.value;
    state.scrollY.set(state.distance.get());
    r.flushUI();
    state.setFiltersOpen(true);
    state = r.render(Scope).props.value;
    state.scrollY.set(state.distance.get() * 0.4);
    r.flushUI();
    state = r.render(Scope).props.value;
    assert.equal(state.filtersOpen, true);
    state.scrollY.set(0);
    r.flushUI();
    state = r.render(Scope).props.value;
    assert.equal(state.filtersOpen, false);
});

test('default header keeps circular Back artwork and the right action in both scroll states', () => {
    const r = runtime();
    const Header = r.load('src/components/layout/header/DormlyHeader.tsx').default;
    const rightAction = React.createElement('MetricsAction');
    const props = {
        title: 'Incidents',
        subtitle: 'Manage incidents',
        onBack() {},
        rightAction,
    };
    for (const compact of [false, true]) {
        r.ctx.compact = compact;
        r.ctx.scrollY.set(compact ? r.ctx.distance.get() : 0);
        const tree = r.render(Header, props);
        const back = nodes(tree).find(
            (node) => node.props.accessibilityLabel === 'Go back'
        );
        assert.equal(back.props.style.width, 48);
        assert.equal(back.props.style.height, 48);
        const face = back.props.children({ pressed: false });
        assert.equal(style(face.props.style).width, compact ? 32 : 40);
        assert.notEqual(
            style(back.props.children({ pressed: true }).props.style).backgroundColor,
            style(face.props.style).backgroundColor
        );
        assert.equal(style(face.props.style).borderRadius, compact ? 16 : 20);
        assert.equal(face.props.children.props.width, 18);
        assert.equal(
            face.props.children.props.children.props.d,
            compact ? 'M8 4 L3 9 L8 14 M3 9 H15' : 'M11 4 L6 9 L11 14'
        );
        assert.ok(nodes(tree).includes(rightAction));
    }
});

test('the shadow and border share the collapse progress below the sticky header group', () => {
    const r = runtime();
    const Chrome = r.load('src/components/layout/header/HeaderChrome.tsx').default;
    const children = [React.createElement('Header', { key: 'header' }), React.createElement('Tabs', { key: 'tabs' })];
    for (const [progress, opacity] of [[0, 0], [0.5, 0], [0.75, 0.5], [1, 1], [0.75, 0.5], [0, 0]]) {
        r.ctx.scrollY.set(progress * r.ctx.distance.get());
        const tree = r.render(Chrome, { children });
        const shadow = React.Children.toArray(tree.props.children).at(-1);
        assert.equal(shadow.props.testID, 'collapsed-header-shadow');
        assert.equal(shadow.props.pointerEvents, 'none');
        assert.ok(Math.abs(style(shadow.props.style).opacity - opacity) < 0.001);
        const [border, gradient] = React.Children.toArray(shadow.props.children);
        assert.equal(border.props.style.borderBottomWidth, 0.5);
        assert.equal(border.props.style.borderBottomColor, 'rgba(25,75,140,0.1)');
        assert.deepEqual(Array.from(gradient.props.colors), [
            'rgba(100,116,139,0.6)', 'rgba(100,116,139,0.25)', 'rgba(100,116,139,0)',
        ]);
        assert.deepEqual(Array.from(gradient.props.locations), [0, 0.4, 1]);
        assert.deepEqual({ ...gradient.props.style }, { position: 'absolute', left: 0, right: 0, top: '100%', height: 8 });
    }
});

test('narrow headers can stack wide actions without losing the new Back or title', () => {
    const dimensions = { width: 320, height: 700, fontScale: 1.5 };
    const r = runtime(context(), false, dimensions);
    const Header = r.load('src/components/layout/header/DormlyHeader.tsx').default;
    const rightAction = React.createElement('WideAction');
    const tree = r.render(Header, {
        title: 'Incident details',
        onBack() {},
        rightAction,
    });
    const actionStack = nodes(tree).find(
        (node) =>
            style(node.props.style).position === 'absolute' &&
            nodes(node).includes(rightAction)
    );
    assert.ok(actionStack);
    assert.equal(
        nodes(tree).find((node) => node.props.accessibilityLabel === 'Go back')
            .props.style.width,
        48
    );
    assert.equal(
        nodes(tree).find((node) => node.props.accessibilityRole === 'header')
            .props.children,
        'Incident details'
    );
});
