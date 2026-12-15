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
            {
                id: 'b',
                name: 'Building A',
                nodeTypeId: 'B',
                genderPolicy: 'FEMALE',
            },
            { id: 'f', name: 'Floor 1', nodeTypeId: 'F', parentId: 'b' },
            {
                id: 'r',
                name: 'Room 101',
                nodeTypeId: 'R',
                parentId: 'f',
                status: 'ENABLE',
                maxCapacity: 4,
                description: 'Full description without truncation',
            },
        ],
        users: [
            { id: 'current', fullName: 'Current Resident' },
            { id: 'ended', fullName: 'Former Resident' },
            { id: 'future', fullName: 'Future Resident' },
        ],
        assignments: [
            {
                id: 'a',
                userId: 'current',
                roomNodeId: 'r',
                startDate: '2026-01-01T00:00:00Z',
                contractUrl: 'https://example.com/contract',
                notes: 'Keep all notes',
                assignedBy: 'manager',
            },
            {
                id: 'old',
                userId: 'ended',
                roomNodeId: 'r',
                startDate: '2025-01-01T00:00:00Z',
                endDate: '2026-01-01T00:00:00Z',
                contractUrl: 'javascript:alert(1)',
            },
            {
                id: 'future',
                userId: 'future',
                roomNodeId: 'r',
                startDate: '2027-01-01T00:00:00Z',
            },
        ],
    };
}
function harness() {
    const states = [],
        cache = new Map();
    let cursor = 0;
    const h = {
        data: fixture(),
        code: 'r',
        calls: [],
        mutations: [],
        dimensions: { width: 390, fontScale: 1 },
    };
    h.query = {
        isLoading: false,
        isError: false,
        isRefetching: false,
        refetch() {
            h.calls.push('refetch');
        },
    };
    const router = {
        back() {
            h.calls.push('back');
        },
        push(value) {
            h.calls.push(value);
        },
    };
    const mocks = {
        react: {
            ...React,
            useRef(initial) {
                const i = cursor++;
                if (!(i in states)) states[i] = { current: initial };
                return states[i];
            },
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
                ['View', 'Text', 'TouchableOpacity', 'RefreshControl'].map(
                    (n) => [n, n]
                )
            ),
            useWindowDimensions: () => h.dimensions,
            Linking: {
                openURL(url) {
                    h.calls.push(url);
                    return Promise.resolve();
                },
            },
        },
        '@/theme/theme': {
            ...tokens,
            DormlyTypography: tokens.DormlyTypographyPlatforms.default,
        },
        '@expo/vector-icons': { Ionicons: 'Icon' },
        '@/components/ui/ActionButton': { __esModule: true, default: 'Button', LabeledButton: require('./helpers/labeled-button-mock.cjs').labeledButtonMock('TouchableOpacity'), ButtonLabel: 'Text' },
        '@/components/ui/SectionCard': 'SectionCard',
        '@/components/layout/header/HeaderChrome': 'HeaderChrome',
        '@/components/layout/header/ScrollHeaderScope': { ScrollHeaderScope: 'Scope' },
        '@/components/layout/header/HeaderScrollView': {
            HeaderScrollView: 'HeaderScrollView',
        },
        '@/components/layout/header/ManagerHeader': { __esModule: true, default: 'Header' },
        '@/features/rooms/hooks/useRoomManagement': {
            useRoomManagement: () => ({ ...h.query, data: h.data }),
            useRefreshRoomManagement: () => async () => {
                h.calls.push('refresh');
            },
        },
        '@/providers/AuthProvider': {
            useAuth: () => ({
                session: { email: 'manager@example.com' },
                hasRole: (role) => role === 'ADMIN' && h.admin !== false,
            }),
        },
        '@/features/room-assignments/room-assignment.api': {
            async assignResident(input, automatic) {
                h.calls.push([
                    'assign',
                    input.roomNodeId,
                    input.userId,
                    automatic,
                ]);
                if (h.assignError) throw h.assignError;
                return {
                    roomNodeId: input.roomNodeId,
                    startDate: input.startDate,
                };
            },
            async moveOutResident(id) {
                h.calls.push(['move-out', id]);
            },
        },
        '@/features/buildings/building-node.api': {
            async deleteManagedNode(id) {
                h.calls.push(['delete', id]);
            },
        },
        '@/features/room-assignments/automatic-room.utils': {
            chooseAutomaticRoom() {
                throw new Error('Unexpected automatic room selection');
            },
        },
        '@/features/rooms/components/RoomEditorPresentation': {
            RoomEditorSheet: 'RoomEditorSheet',
            RoomEditorNote: 'RoomEditorNote',
            RoomEditorSection: 'RoomEditorSection',
        },
        '@/features/rooms/room-management.utils': require('../src/features/rooms/room-management.utils.ts'),
        '@tanstack/react-query': {
            useMutation(options) {
                const value = {
                    ...options,
                    isPending: false,
                    async mutate(value) {
                        try {
                            const result = await options.mutationFn(value);
                            await options.onSuccess?.(result);
                        } catch (error) {
                            if (!options.onError) throw error;
                            await options.onError(error);
                        } finally {
                            options.onSettled?.();
                        }
                    },
                };
                h.mutations.push(value);
                return value;
            },
        },
        'expo-router': {
            useRouter: () => router,
            useLocalSearchParams: () => ({ code: h.code }),
        },
        'sonner-native': {
            toast: {
                success() {},
                error(message) {
                    h.calls.push(message);
                },
            },
        },
        '@/features/buildings/components/BuildingNodeEditor': 'NodeEditor',
        '@/features/room-assignments/components/RoomAssignmentEditor': 'AssignmentEditor',
        '@/components/forms/DateTimeFields': 'DateTimeFields',
        '@/components/forms/ManagementFormControls': {
            ManagementButton: 'ManagementButton',
            ManagementChoice: 'ManagementChoice',
            ManagementInput: 'ManagementInput',
            ManagementSheet: 'ManagementSheet',
            ManagementConfirm: 'Confirm',
            ManagementQueryState: 'QueryState',
        },
        '@/features/rooms/components/managementError': require('../src/features/rooms/components/managementError.ts'),
        '@/features/users/admin-user.api': { getAdminUsers: async () => h.data.users },
    };
    const files = {
        '@/components/data-display/DetailFacts':
            'src/components/data-display/DetailFacts.tsx',
        '@/features/rooms/components/room-detail.styles':
            'src/features/rooms/components/room-detail.styles.ts',
        '@/features/room-assignments/components/RoomAssignmentItem':
            'src/features/room-assignments/components/RoomAssignmentItem.tsx',
        '@/features/buildings/components/LocationDetailContent':
            'src/features/buildings/components/LocationDetailContent.tsx',
        '@/features/buildings/components/LocationDeleteButton':
            'src/features/buildings/components/LocationDeleteButton.tsx',
        '@/features/rooms/components/RoomDetailContent':
            'src/features/rooms/components/RoomDetailContent.tsx',
        '@/features/room-assignments/components/ResidentAssignments':
            'src/features/room-assignments/components/ResidentAssignments.tsx',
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
        h.mutations = [];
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
function button(tree, label) {
    return nodes(tree).find(
        (n) =>
            n.props.label === label ||
            n.props.accessibilityLabel === label ||
            (n.type === 'TouchableOpacity' && text(n).trim() === label)
    );
}
const roomPath = 'src/features/rooms/screens/RoomDetailScreen.tsx';

test('room summary preserves hierarchy/inherited gender/full description and unavailable/overcapacity values', () => {
    const h = harness(),
        { RoomSummary } = h.load(
            'src/features/rooms/components/RoomDetailContent.tsx'
        );
    const node = h.data.nodes[2];
    let tree = h.render(RoomSummary, { node, data: h.data, occupied: 1 });
    assert.match(text(tree), /Building A \/ Floor 1 \/ Room 101/);
    assert.match(text(tree), /Female/);
    assert.match(text(tree), /3 vacant beds/);
    assert.ok(
        nodes(tree).some(
            (n) => n.props.selectable && text(n) === node.description
        )
    );
    node.maxCapacity = null;
    tree = h.render(RoomSummary, { node, data: h.data, occupied: 1 });
    assert.match(text(tree), /Capacity not available/);
    assert.doesNotMatch(text(tree), /NaN|Infinity/);
    node.maxCapacity = 1;
    tree = h.render(RoomSummary, { node, data: h.data, occupied: 3 });
    assert.match(text(tree), /Above recorded capacity/);
    assert.match(text(tree), /0 vacant beds/);
});

test('room detail keeps actual current/history filters, resident links, contracts and confirmed move-out', async () => {
    const h = harness(),
        Screen = h.load(roomPath).default;
    let tree = h.render(Screen);
    assert.match(text(tree), /Current Resident/);
    assert.match(text(tree), /Assignment period/);
    assert.match(text(tree), /\b\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}\b(?!:)/);
    assert.doesNotMatch(text(tree), /Former Resident|Future Resident/);
    assert.equal(button(tree, 'Delete room').props.disabled, true);
    button(tree, 'View resident Current Resident').props.onPress();
    assert.equal(h.calls.at(-1).pathname, '/operations/details/student/[id]');
    assert.doesNotMatch(text(tree), /Open room/);
    assert.equal(button(tree, 'Open contract').props.colorStyle, 'ghost');
    button(tree, 'Open contract').props.onPress();
    assert.equal(h.calls.at(-1), 'https://example.com/contract');
    button(tree, 'View assignment history').props.onPress();
    tree = h.render(Screen);
    assert.match(text(tree), /Former Resident/);
    assert.match(text(tree), /Future Resident/);
    assert.match(text(tree), /Assignment period/);
    assert.match(text(tree), /Open-ended/);
    assert.match(text(tree), /SCHEDULED/);
    assert.match(text(tree), /ENDED/);
    assert.doesNotMatch(text(tree), /Open room/);
    assert.equal(button(tree, 'Open contract').props.colorStyle, 'ghost');
    assert.equal(
        nodes(tree).filter(
            (n) =>
                n.type === 'TouchableOpacity' &&
                text(n).trim() === 'Move out resident'
        ).length,
        1
    );
    assert.equal(
        nodes(tree).filter(
            (n) =>
                n.type === 'TouchableOpacity' &&
                text(n).trim() === 'Open contract'
        ).length,
        1
    );
    button(tree, 'Move out resident').props.onPress();
    tree = h.render(Screen);
    const confirm = nodes(tree).find((n) => n.type === 'Confirm');
    assert.equal(confirm.props.title, 'Move out resident?');
    assert.equal(
        h.calls.filter((x) => Array.isArray(x) && x[0] === 'move-out').length,
        0
    );
    await confirm.props.onConfirm();
    assert.ok(
        h.calls.some(
            (x) => Array.isArray(x) && x[0] === 'move-out' && x[1] === 'current'
        )
    );
    assert.ok(h.calls.includes('refresh'));
});

test('room actions retain editor bindings, room id, delete guards and confirmation flow', async () => {
    const h = harness(),
        Screen = h.load(roomPath).default;
    h.data.assignments = [];
    let tree = h.render(Screen);
    button(tree, 'Edit room').props.onPress();
    tree = h.render(Screen);
    let editor = nodes(tree).find((n) => n.type === 'NodeEditor');
    assert.equal(editor.props.node.id, 'r');
    assert.equal(editor.props.roomDetail, true);
    editor.props.onClose();
    tree = h.render(Screen);
    button(tree, 'Assign resident').props.onPress();
    tree = h.render(Screen);
    editor = nodes(tree).find((n) => n.type === 'AssignmentEditor');
    assert.equal(editor.props.initialRoomId, 'r');
    assert.equal(editor.props.roomDetail, true);
    editor.props.onClose();
    tree = h.render(Screen);
    assert.equal(button(tree, 'Delete room').props.disabled, false);
    button(tree, 'Delete room').props.onPress();
    tree = h.render(Screen);
    const confirm = nodes(tree).find((n) => n.type === 'Confirm');
    assert.equal(confirm.props.title, 'Delete location?');
    await confirm.props.onConfirm();
    assert.ok(
        h.calls.some(
            (x) => Array.isArray(x) && x[0] === 'delete' && x[1] === 'r'
        )
    );
    assert.ok(h.calls.includes('back'));
    const guarded = harness();
    guarded.data.assignments = [];
    guarded.data.nodes[2].currentOccupancy = 1;
    assert.equal(
        button(guarded.render(guarded.load(roomPath).default), 'Delete room')
            .props.disabled,
        true
    );
});

test('non-room detail and default assignment list keep existing navigation and action guards', () => {
    const h = harness(),
        Screen = h.load(roomPath).default;
    h.code = 'b';
    let tree = h.render(Screen);
    assert.match(text(tree), /Floors \(1\)/);
    assert.equal(button(tree, 'Edit room'), undefined);
    assert.equal(button(tree, 'Assign resident'), undefined);
    assert.equal(button(tree, 'Edit location').props.size, 'form');
    assert.equal(button(tree, 'Edit location').props.colorStyle, 'outline');
    assert.equal(button(tree, 'Edit location').props.colorFamily, 'blue');
    assert.equal(button(tree, 'Delete location').props.disabled, true);
    assert.equal(button(tree, 'Delete location').props.size, 'form');
    assert.equal(
        button(tree, 'Delete location').props.colorStyle,
        'saturated'
    );
    button(tree, 'Open Floor 1').props.onPress();
    assert.equal(h.calls.at(-1).params.code, 'f');
    h.code = 'f';
    tree = h.render(Screen);
    assert.match(text(tree), /Rooms \(1\)/);
    assert.equal(button(tree, 'Edit location').props.size, 'form');
    assert.equal(button(tree, 'Delete location').props.size, 'form');
    button(tree, 'Open Room 101').props.onPress();
    assert.equal(h.calls.at(-1).params.code, 'r');
    button(tree, 'Edit location').props.onPress();
    tree = h.render(Screen);
    const editor = nodes(tree).find((node) => node.type === 'NodeEditor');
    assert.equal(editor.props.node.id, 'f');
    assert.equal(editor.props.locationSheet, true);
    const Assignments = h.load(
        'src/features/room-assignments/components/ResidentAssignments.tsx'
    ).default;
    tree = h.render(Assignments, {
        data: h.data,
        assignments: h.data.assignments,
    });
    assert.match(text(tree), /CURRENT/);
    assert.match(text(tree), /SCHEDULED/);
    assert.match(text(tree), /ENDED/);
    button(tree, 'Current Resident').props.onPress();
    assert.equal(h.calls.at(-1).params.id, 'current');
    assert.equal(
        nodes(tree).filter(
            (n) =>
                n.type === 'TouchableOpacity' &&
                text(n).trim() === 'Open contract'
        ).length,
        1
    );
    assert.equal(
        nodes(tree).filter(
            (n) =>
                n.type === 'TouchableOpacity' &&
                text(n).trim() === 'Move out resident'
        ).length,
        1
    );
});

test('building and floor delete actions keep the danger style and require confirmation from an admin', async () => {
    for (const code of ['b', 'f']) {
        const h = harness();
        h.code = code;
        h.data.nodes = h.data.nodes.filter((node) => node.parentId !== code);
        const Screen = h.load(roomPath).default;

        h.admin = false;
        const staffTree = h.render(Screen);
        assert.equal(button(staffTree, 'Edit location'), undefined);
        assert.equal(button(staffTree, 'Delete location'), undefined);

        h.admin = true;
        const remove = button(h.render(Screen), 'Delete location');
        assert.equal(remove.props.disabled, false);
        assert.equal(remove.props.colorStyle, 'saturated');
        assert.equal(remove.props.colorFamily, 'red');
        remove.props.onPress();
        assert.equal(h.calls.length, 0);

        const confirm = nodes(h.render(Screen)).find(
            (node) => node.type === 'Confirm'
        );
        assert.equal(confirm.props.title, 'Delete location?');
        await confirm.props.onConfirm();
        assert.ok(
            h.calls.some(
                (call) => Array.isArray(call) && call[0] === 'delete' && call[1] === code
            )
        );
    }
});

test('room loading/missing/retry/refresh and large-type actions retain their contracts', () => {
    const h = harness(),
        Screen = h.load(roomPath).default;
    h.dimensions = { width: 320, fontScale: 2 };
    let tree = h.render(Screen);
    const scroll = nodes(tree).find((n) => n.type === 'HeaderScrollView');
    scroll.props.refreshControl.props.onRefresh();
    assert.equal(h.calls.at(-1), 'refetch');
    button(tree, 'Edit room').props.onPress();
    tree = h.render(Screen);
    assert.ok(nodes(tree).some((n) => n.type === 'NodeEditor'));
    const missing = harness();
    missing.code = 'unknown';
    tree = missing.render(missing.load(roomPath).default);
    assert.match(text(tree), /Location not found/);
    const state = nodes(tree).find((n) => n.type === 'QueryState');
    state.props.retry();
    assert.equal(missing.calls.at(-1), 'refetch');
});

test('assignment from Room Detail displays and submits only the room in context', async () => {
    const h = harness();
    const Editor = h.load(
        'src/features/room-assignments/components/RoomAssignmentEditor.tsx'
    ).default;
    h.data.assignments = [];
    h.data.users[0].isActive = true;
    h.data.users[0].roles = ['USER'];
    const otherRoom = { ...h.data.nodes[2], id: 'other', name: 'Room 102' };
    h.data.nodes.push(otherRoom);
    const props = {
        data: h.data,
        roomDetail: true,
        initialRoomId: 'r',
        onClose() {},
    };
    let tree = h.render(Editor, props);
    assert.match(text(tree), /Building A \/ Floor 1 \/ Room 101/);
    assert.deepEqual(
        nodes(tree)
            .filter((n) => n.type === 'ManagementChoice')
            .map((n) => n.props.label),
        ['Resident']
    );
    nodes(tree)
        .find((n) => n.type === 'ManagementChoice')
        .props.onChange('current');

    const currentRoomProps = { ...props, initialRoomId: 'other' };
    tree = h.render(Editor, currentRoomProps);
    const action = nodes(tree).find((n) => n.type === 'RoomEditorSheet').props
        .action;
    assert.match(text(tree), /Building A \/ Floor 1 \/ Room 102/);
    assert.equal(action.disabled, false);
    action.onPress();
    assert.deepEqual(
        h.calls.find((entry) => entry[0] === 'assign'),
        ['assign', 'other', 'current', false]
    );

    otherRoom.status = 'DISABLED';
    tree = h.render(Editor, currentRoomProps);
    assert.equal(
        nodes(tree).find((n) => n.type === 'RoomEditorSheet').props.action
            .disabled,
        true
    );
    assert.match(text(tree), /unavailable for assignments/);

    const general = h.render(Editor, { data: h.data, onClose() {} });
    const method = nodes(general).find(
        (n) => n.props.label === 'Assignment method'
    );
    assert.ok(method.props.options.some((option) => option.value === 'AUTO'));
    const manage = h.render(Editor, {
        data: h.data,
        manageSheet: true,
        onClose() {},
    });
    const manageSheet = nodes(manage).find((node) => node.type === 'RoomEditorSheet');
    assert.equal(manageSheet.props.title, 'Assign resident');
    assert.equal(manageSheet.props.useButtonPalette, true);
    const manageChoices = nodes(manage).filter(
        (node) => node.type === 'ManagementChoice'
    );
    assert.deepEqual(
        manageChoices.map((node) => node.props.label),
        ['Resident', 'Assignment method', 'Room']
    );
    assert.ok(
        manageChoices[1].props.options.some((option) => option.value === 'AUTO')
    );
});

test('resident history cards show assignment details without navigation or action controls', () => {
    const h = harness();
    const Assignments = h.load(
        'src/features/room-assignments/components/ResidentAssignments.tsx'
    ).default;
    const tree = h.render(Assignments, {
        assignments: h.data.assignments,
        data: h.data,
        presentation: 'compact',
        groupedCards: true,
        readOnlyCards: true,
    });
    assert.match(text(tree), /Room 101/);
    assert.match(text(tree), /Keep all notes/);
    assert.match(text(tree), /CURRENT/);
    assert.equal(
        nodes(tree).some((node) => node.props.onPress),
        false
    );
    assert.equal(
        nodes(tree).some((node) => node.props.name === 'location-outline'),
        false
    );
});

test('Manage location sheet keeps the create hierarchy editable and shows the edit hierarchy as context', () => {
    const path = 'src/features/buildings/components/BuildingNodeEditor.tsx';
    const h = harness();
    const Editor = h.load(path).default;
    const props = { data: h.data, locationSheet: true, onClose() {} };
    let tree = h.render(Editor, props);
    const add = nodes(tree).find((node) => node.type === 'RoomEditorSheet');
    assert.equal(add.props.title, 'Add location');
    assert.equal(add.props.useButtonPalette, true);
    const type = nodes(tree).find(
        (node) => node.props.label === 'Location type'
    );
    assert.equal(type.props.disabled, false);
    type.props.onChange('F');
    tree = h.render(Editor, props);
    const parent = nodes(tree).find(
        (node) => node.props.label === 'Parent location'
    );
    assert.ok(parent.props.options.some((option) => option.value === 'b'));
    assert.equal(parent.props.value, '');
    assert.equal(
        nodes(tree).find((node) => node.props.label === 'Status').props.value,
        'ENABLE'
    );

    const edit = harness();
    tree = edit.render(edit.load(path).default, {
        ...props,
        data: edit.data,
        node: edit.data.nodes[1],
    });
    const sheet = nodes(tree).find((node) => node.type === 'RoomEditorSheet');
    assert.equal(sheet.props.title, 'Edit location');
    assert.equal(sheet.props.useButtonPalette, true);
    assert.match(text(tree), /Building A \/ Floor 1/);
    assert.equal(
        nodes(tree).some(
            (node) =>
                node.props.label === 'Location type' ||
                node.props.label === 'Parent location'
        ),
        false
    );
});

test('Staff can assign a resident from Room Detail without room editing or deletion controls', () => {
    const h = harness();
    h.admin = false;
    const Screen = h.load(roomPath).default;
    const tree = h.render(Screen);
    assert.equal(
        typeof button(tree, 'Assign resident').props.onPress,
        'function'
    );
    assert.equal(button(tree, 'Edit room'), undefined);
    assert.equal(button(tree, 'Delete room'), undefined);
});

test('automatic assignment submits to the backend even when the directory has no gender field', () => {
    const h = harness();
    const Editor = h.load(
        'src/features/room-assignments/components/RoomAssignmentEditor.tsx'
    ).default;
    const resident = h.data.users[0];
    resident.isActive = true;
    resident.roles = ['USER'];
    delete resident.gender;
    const props = {
        data: h.data,
        manageSheet: true,
        onClose() {},
    };
    let tree = h.render(Editor, props);
    nodes(tree)
        .find((node) => node.props.label === 'Resident')
        ?.props.onChange(resident.id);
    nodes(tree)
        .find((node) => node.props.label === 'Assignment method')
        .props.onChange('AUTO');
    tree = h.render(Editor, props);
    nodes(tree)
        .find((node) => node.type === 'RoomEditorSheet')
        .props.action.onPress();
    assert.deepEqual(
        h.calls.find((entry) => entry[0] === 'assign'),
        ['assign', undefined, resident.id, true]
    );
});

test('assignment refusals keep the note and allow retry, but a timeout blocks resending from the same draft', async () => {
    const h = harness();
    const Editor = h.load(
        'src/features/room-assignments/components/RoomAssignmentEditor.tsx'
    ).default;
    h.data.assignments = [];
    const resident = h.data.users[0];
    resident.isActive = true;
    resident.roles = ['USER'];
    const props = {
        data: h.data,
        roomDetail: true,
        initialUserId: resident.id,
        initialRoomId: 'r',
        onClose() {},
    };
    const input = (tree, label) =>
        nodes(tree).find(
            (n) => n.type === 'ManagementInput' && n.props.label === label
        );
    const action = (tree) =>
        nodes(tree).find((n) => n.type === 'RoomEditorSheet').props.action;
    input(h.render(Editor, props), 'Notes (optional)').props.onChangeText(
        'Keep this note'
    );

    h.assignError = {
        isAxiosError: true,
        response: { status: 409, data: { errorCode: 'ROOM-001' } },
    };
    action(h.render(Editor, props)).onPress();
    await new Promise(setImmediate);
    let tree = h.render(Editor, props);
    assert.equal(input(tree, 'Notes (optional)').props.value, 'Keep this note');
    assert.match(text(tree), /allocation is busy/);
    assert.equal(action(tree).disabled, false);

    h.assignError = { isAxiosError: true, code: 'ECONNABORTED' };
    action(tree).onPress();
    await new Promise(setImmediate);
    tree = h.render(Editor, props);
    assert.equal(input(tree, 'Notes (optional)').props.value, 'Keep this note');
    assert.match(text(tree), /Could not confirm the result/);
    assert.equal(action(tree).disabled, true);
    action(tree).onPress();
    assert.equal(
        h.calls.filter((call) => Array.isArray(call) && call[0] === 'assign')
            .length,
        2
    );
});
