const loadQueryKeyModule = require('./helpers/query-key-modules.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const tokens = require('../src/theme/dormly-tokens');

function fixture() {
    return {
        asOf: Date.parse('2026-12-03T12:00:00Z'),
        nodeTypes: [
            { id: 'B', name: 'Building', level: 1 },
            { id: 'F', name: 'Floor', level: 3 },
            { id: 'R', name: 'Room', level: 4 },
        ],
        nodes: [
            { id: 'b', name: 'Building A', nodeTypeId: 'B' },
            { id: 'f', name: 'Floor 1', nodeTypeId: 'F', parentId: 'b' },
            { id: 'r', name: 'Room 101', nodeTypeId: 'R', parentId: 'f' },
        ],
        users: [
            {
                id: 'u',
                fullName: 'Nguyen An',
                email: 'an@example.com',
                avatar: 'https://example.com/avatar',
                isActive: true,
                roles: ['USER'],
                phoneNumber: '0123456789',
                gender: 'FEMALE',
                dateOfBirth: '2004-02-29T00:00:00',
            },
        ],
        assignments: [
            { id: 'a', userId: 'u', roomNodeId: 'r', startDate: '2026-01-01' },
            {
                id: 'old',
                userId: 'u',
                roomNodeId: 'r',
                startDate: '2025-01-01',
                endDate: '2026-01-01',
            },
            {
                id: 'other',
                userId: 'other',
                roomNodeId: 'r',
                startDate: '2026-01-01',
            },
        ],
    };
}
const document = {
    id: 'd',
    documentType: 'STUDENT_CARD',
    status: 'REJECTED',
    fileUrl: '/private/document',
    rejectReason: 'Full review reason',
    createdAt: 'not-a-date',
};
function harness() {
    const states = [],
        cache = new Map();
    let cursor = 0;
    const h = {
        data: fixture(),
        id: 'u',
        calls: [],
        dimensions: { width: 390, fontScale: 1 },
    };
    h.query = {
        isLoading: false,
        isError: false,
        isRefetching: false,
        refetch() {
            h.calls.push('base-refresh');
        },
    };
    h.profile = {
        data: {
            academic: {
                id: 'u',
                studentCode: 'ST001',
                major: 'Software Engineering',
                identityNumber: 'ID123',
                startYear: 2022,
                endYear: 2026,
                sleepTime: '23:00',
                wakeUpTime: '06:00',
                roommatePreference: 'Full roommate preference text',
                traits: ['Quiet', 'Early riser'],
            },
            documents: [document],
        },
        isLoading: false,
        isError: false,
        isRefetching: false,
        refetch() {
            h.calls.push('profile-refresh');
        },
    };
    const mocks = {
        react: {
            ...React,
            useState(initial) {
                const i = cursor++;
                if (!(i in states)) states[i] = initial;
                return [
                    states[i],
                    (next) => {
                        states[i] =
                            typeof next === 'function' ? next(states[i]) : next;
                    },
                ];
            },
        },
        'react-native': {
            ...Object.fromEntries(
                [
                    'View',
                    'Text',
                    'TouchableOpacity',
                    'RefreshControl',
                    'Image',
                ].map((n) => [n, n])
            ),
            useWindowDimensions: () => h.dimensions,
        },
        '@/theme/theme': {
            ...tokens,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        '@/components/ui/ActionButton': 'Button',
        '@/features/rooms/room-management.utils': require('../src/features/rooms/room-management.utils.ts'),
        '@/components/layout/header/HeaderChrome': 'HeaderChrome',
        '@/components/layout/header/ScrollHeaderScope': { ScrollHeaderScope: 'Scope' },
        '@/components/layout/header/HeaderScrollView': {
            HeaderScrollView: 'HeaderScrollView',
        },
        '@/components/manager-dashboard': { ManagerHeader: 'Header' },
        '@/features/rooms/hooks/useRoomManagement': {
            useRoomManagement: () => ({ ...h.query, data: h.data }),
        },
        '@/features/residents/resident-profile.api': {
            getResidentProfileData(id) {
                h.calls.push(['profile-api', id]);
            },
        },
        '@tanstack/react-query': {
            useQuery(options) {
                h.options = options;
                return h.profile;
            },
        },
        'expo-router': {
            useLocalSearchParams: () => ({ id: h.id }),
            useRouter: () => ({
                back() {
                    h.calls.push('back');
                },
                push(value) {
                    h.calls.push(value);
                },
            }),
        },
        '@/features/room-assignments/components/ResidentAssignments': 'Assignments',
        '@/features/residents/components/ResidentContactEditor': 'ContactEditor',
        '@/features/residents/components/ResidentDocumentPreview': 'Preview',
        '@/features/room-assignments/components/RoomAssignmentEditor': 'AssignmentEditor',
        '@/components/manager-management/ManagementFormControls': {
            ManagementQueryState: 'QueryState',
        },
        '@/providers/AuthProvider': { useAuth: () => ({ hasRole: () => true }) },
        '@/features/rooms/components/managementError': {
            accessError: () => undefined,
        },
    };
    const files = {
        '@/features/rooms/components/RoomDetailFacts':
            'src/features/rooms/components/RoomDetailFacts.tsx',
        '@/features/rooms/components/room-detail.styles':
            'src/features/rooms/components/room-detail.styles.ts',
        '@/features/rooms/components/RoomDetailContent':
            'src/features/rooms/components/RoomDetailContent.tsx',
        '@/features/buildings/components/LocationDeleteButton':
            'src/features/buildings/components/LocationDeleteButton.tsx',
        '@/features/residents/components/ResidentDetailContent':
            'src/features/residents/components/ResidentDetailContent.tsx',
        '@/features/residents/components/ResidentProfileSections':
            'src/features/residents/components/ResidentProfileSections.tsx',
        '@/features/residents/screens/ResidentDetailScreen':
            'src/features/residents/screens/ResidentDetailScreen.tsx',
    };
    h.load = (file) => {
        if (cache.has(file)) return cache.get(file);
        const module = { exports: {} };
        const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
            compilerOptions: {
                module: ts.ModuleKind.CommonJS,
                jsx: ts.JsxEmit.ReactJSX,
                esModuleInterop: true,
            },
        }).outputText;
        vm.runInNewContext(code, {
            module,
            exports: module.exports,
            require(name) {
                const queryModule = loadQueryKeyModule(name);
                if (queryModule) return queryModule;
                if (name === 'react/jsx-runtime') return require(name);
                if (name in mocks) return mocks[name];
                if (name in files) return h.load(files[name]);
                throw Error('Unexpected import ' + name);
            },
        });
        cache.set(file, module.exports);
        return module.exports;
    };
    function expand(node) {
        if (!React.isValidElement(node)) return node;
        if (typeof node.type === 'function')
            return expand(node.type(node.props));
        return React.cloneElement(
            node,
            {},
            ...React.Children.toArray(node.props.children).map(expand)
        );
    }
    h.render = (Component, props = {}) => {
        cursor = 0;
        return expand(React.createElement(Component, props));
    };
    return h;
}
function nodes(node) {
    return React.isValidElement(node)
        ? [node, ...React.Children.toArray(node.props.children).flatMap(nodes)]
        : [];
}
function text(node) {
    return typeof node === 'string' || typeof node === 'number'
        ? String(node)
        : React.isValidElement(node)
          ? React.Children.toArray(node.props.children).map(text).join(' ')
          : '';
}
const byLabel = (tree, label) =>
    nodes(tree).find(
        (n) => n.props.label === label || n.props.accessibilityLabel === label
    );
const viewPath =
    'src/features/residents/components/ResidentDetailContent.tsx';
const screenPath =
    'src/features/residents/screens/ResidentDetailScreen.tsx';

test('existing manager resident detail route exports the Residents feature screen', () => {
    const h = harness();
    assert.equal(
        h.load('src/app/manager-details/student/[id].tsx').default,
        h.load(screenPath).default
    );
});

test('resident summary shows real identity/contact/current room and avatar falls back to initials on error', () => {
    const h = harness(),
        { ResidentSummary } = h.load(viewPath),
        props = {
            user: h.data.users[0],
            data: h.data,
            onEdit() {},
            onAssign() {},
            onRoom: (id) => h.calls.push(id),
        };
    let tree = h.render(ResidentSummary, props);
    assert.match(text(tree), /Nguyen An/);
    assert.match(text(tree), /0123456789/);
    assert.match(text(tree), /2004-02-29/);
    assert.equal(
        nodes(tree).filter((n) =>
            n.props.accessibilityLabel?.startsWith('Open room ')
        ).length,
        1
    );
    byLabel(tree, 'Open room Building A / Floor 1 / Room 101').props.onPress();
    assert.equal(h.calls.at(-1), 'r');
    const image = nodes(tree).find((n) => n.type === 'Image');
    assert.equal(image.props.source.uri, props.user.avatar);
    image.props.onError();
    tree = h.render(ResidentSummary, props);
    assert.equal(
        nodes(tree).some((n) => n.type === 'Image'),
        false
    );
    assert.match(text(tree), /NA/);
});

test('inactive/no-room/missing contact states and multiple current rooms preserve accurate meaning', () => {
    const h = harness(),
        { ResidentSummary } = h.load(viewPath);
    h.dimensions = { width: 320, fontScale: 2 };
    const user = {
        ...h.data.users[0],
        isActive: false,
        phoneNumber: null,
        gender: null,
        dateOfBirth: null,
        avatar: null,
    };
    h.data.assignments = [];
    let tree = h.render(ResidentSummary, {
        user,
        data: h.data,
        onEdit() {},
        onAssign() {},
        onRoom() {},
    });
    assert.match(text(tree), /Inactive/);
    assert.match(text(tree), /No current room assignment/);
    assert.match(text(tree), /Not provided/);
    assert.equal(byLabel(tree, 'Assign / change room').props.disabled, true);
    assert.equal(byLabel(tree, 'Edit contact').props.disabled, undefined);
    h.data.nodes.push({
        id: 'r2',
        name: 'Room 102',
        nodeTypeId: 'R',
        parentId: 'f',
    });
    h.data.assignments = [
        { id: 'one', userId: 'u', roomNodeId: 'r', startDate: '2026-01-01' },
        { id: 'two', userId: 'u', roomNodeId: 'r2', startDate: '2026-01-01' },
        { id: 'later', userId: 'u', roomNodeId: 'r2', startDate: '2027-01-01' },
    ];
    tree = h.render(ResidentSummary, {
        user,
        data: h.data,
        onEdit() {},
        onAssign() {},
        onRoom() {},
    });
    assert.equal(
        nodes(tree).filter((n) =>
            n.props.accessibilityLabel?.startsWith('Open room ')
        ).length,
        2
    );
});

test('academic/preferences/documents keep all fields, full text and exact view-file callback', () => {
    const h = harness(),
        Sections = h.load(
            'src/features/residents/components/ResidentProfileSections.tsx'
        ).default;
    const tree = h.render(Sections, {
            profile: h.profile.data,
            onViewDocument: (value) => h.calls.push(value),
        }),
        output = text(tree);
    for (const value of [
        'ST001',
        'Software Engineering',
        'ID123',
        '2022',
        '2026',
        '23:00',
        '06:00',
        'Full roommate preference text',
        'Quiet',
        'Early riser',
        'Full review reason',
        'not-a-date',
    ])
        assert.ok(output.includes(value), value);
    assert.ok(
        nodes(tree).some(
            (n) =>
                n.props.selectable &&
                text(n) === 'Full roommate preference text'
        )
    );
    byLabel(tree, 'View STUDENT CARD file').props.onPress();
    assert.equal(h.calls.at(-1), document);
    assert.match(
        output,
        /Document review actions are available in the Resident tab/
    );
});

test('empty profile/documents and unknown document state stay explicit without fabricated data', () => {
    const h = harness(),
        Sections = h.load(
            'src/features/residents/components/ResidentProfileSections.tsx'
        ).default;
    let tree = h.render(Sections, {
        profile: { academic: null, documents: [] },
        onViewDocument() {},
    });
    assert.match(text(tree), /has not completed an academic profile/);
    assert.match(text(tree), /No personal documents uploaded/);
    assert.doesNotMatch(text(tree), /Living preferences|ST001/);
    const { ResidentDocumentRow } = h.load(viewPath);
    tree = h.render(ResidentDocumentRow, {
        document: {
            ...document,
            status: 'UNKNOWN',
            rejectReason: null,
            createdAt: null,
        },
        onView() {},
    });
    assert.match(text(tree), /UNKNOWN/);
    assert.doesNotMatch(text(tree), /APPROVED|Submitted|Reason:/);
});

test('resident route retains profile query, editors, inactive assignment guard and document preview', () => {
    const h = harness(),
        Screen = h.load(screenPath).default;
    let tree = h.render(Screen);
    assert.equal(h.options.queryKey[0], 'resident-profile');
    assert.equal(h.options.queryKey[1], 'u');
    assert.equal(h.options.enabled, true);
    h.options.queryFn();
    assert.deepEqual(h.calls.at(-1), ['profile-api', 'u']);
    byLabel(tree, 'Edit contact').props.onPress();
    tree = h.render(Screen);
    let editor = nodes(tree).find((n) => n.type === 'ContactEditor');
    assert.equal(editor.props.user.id, 'u');
    editor.props.onClose();
    tree = h.render(Screen);
    const assignButton = byLabel(tree, 'Assign / change room');
    assert.equal(assignButton.props.label, 'Assign\nChange room');
    assignButton.props.onPress();
    tree = h.render(Screen);
    editor = nodes(tree).find((n) => n.type === 'AssignmentEditor');
    assert.equal(editor.props.residentDetail, true);
    assert.equal(editor.props.initialUserId, 'u');
    editor.props.onClose();
    tree = h.render(Screen);
    byLabel(tree, 'View STUDENT CARD file').props.onPress();
    tree = h.render(Screen);
    const preview = nodes(tree).find((n) => n.type === 'Preview');
    assert.equal(preview.props.document, document);
    preview.props.onClose();
    tree = h.render(Screen);
    assert.equal(
        nodes(tree).find((n) => n.type === 'Preview').props.document,
        null
    );
    const assignments = nodes(tree).find((n) => n.type === 'Assignments');
    assert.equal(assignments.props.presentation, 'compact');
    assert.equal(assignments.props.readOnlyCards, true);
    assert.equal(assignments.props.assignments.length, 2);
    assert.ok(assignments.props.assignments.every((a) => a.userId === 'u'));
    h.data.users[0].isActive = false;
    tree = h.render(Screen);
    assert.equal(byLabel(tree, 'Assign / change room').props.disabled, true);
});

test('base/profile refresh/retry/loading/missing role states keep prior guards and cached content policy', () => {
    const h = harness(),
        Screen = h.load(screenPath).default;
    let tree = h.render(Screen);
    nodes(tree)
        .find((n) => n.type === 'HeaderScrollView')
        .props.refreshControl.props.onRefresh();
    assert.deepEqual(h.calls, ['base-refresh', 'profile-refresh']);
    h.profile.isError = true;
    tree = h.render(Screen);
    byLabel(
        tree,
        'Could not load academic profile or documents. Tap to retry.'
    ).props.onPress();
    assert.equal(h.calls.at(-1), 'profile-refresh');
    assert.match(text(tree), /ST001/);
    delete h.profile.data;
    h.profile.isError = false;
    h.profile.isLoading = true;
    tree = h.render(Screen);
    assert.match(text(tree), /Loading academic profile and documents/);
    assert.doesNotMatch(text(tree), /ST001/);
    h.data.users[0].roles = ['ADMIN'];
    h.profile.isLoading = false;
    tree = h.render(Screen);
    assert.match(text(tree), /Resident not found/);
    assert.equal(byLabel(tree, 'Edit contact'), undefined);
    assert.equal(
        nodes(tree).some((n) => n.type === 'Assignments'),
        false
    );
});
