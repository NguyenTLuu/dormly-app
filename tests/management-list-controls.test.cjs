const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const tokens = require('../src/theme/dormly-tokens');

function harness() {
    const state = [];
    let cursor = 0;
    const module = { exports: {} };
    const source = fs.readFileSync('src/components/manager-management/ManagementListControls.tsx', 'utf8');
    const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    vm.runInNewContext(code, { module, exports: module.exports, require(name) {
        if (name === '@/components/ui/ActionButton') return { LabeledButton: 'TouchableOpacity', ButtonLabel: 'Text' };
        if (name === '@/components/forms/SelectionControls') return require('./helpers/filter-chip-mock.cjs');
        if (name === 'react/jsx-runtime') return require(name);
        if (name === 'react') return { useState(initial) { const index = cursor++; if (!(index in state)) state[index] = initial; return [state[index], (next) => { state[index] = typeof next === 'function' ? next(state[index]) : next; }]; } };
        if (name === 'react-native') return { View: 'View', Text: 'Text', TouchableOpacity: 'TouchableOpacity' };
        if (name === '@expo/vector-icons') return { Ionicons: 'Ionicons' };
        if (name.includes('KeyboardAwareScrollView')) return { KeyboardAwareScrollView: 'ScrollView' };
        if (name === '@/theme/theme') return { ...tokens, DormlyTypography: tokens.DormlyTypographyPlatforms.default };
        throw Error(`Unexpected import ${name}`);
    } });
    return { controls: module.exports, render(fn, props) { cursor = 0; return fn(props); } };
}

function nodes(node) {
    if (node == null || typeof node !== 'object') return [];
    if (Array.isArray(node)) return node.flatMap(nodes);
    return [node, ...nodes(node.props?.children)];
}
function groupFixture() {
    const h = harness();
    const changes = [];
    const group = { id: 'status', label: 'Account status', icon: 'filter-outline', value: 'ACTIVE', options: [{ value: 'ALL', label: 'All' }, { value: 'ACTIVE', label: 'Active' }], onChange: (value) => changes.push(value) };
    const panel = h.controls.ManagementFilterPanel({ groups: [group] });
    const element = nodes(panel).find((node) => node.type?.name === 'FilterGroup');
    return { h, group, changes, element, render: () => h.render(element.type, element.props) };
}

test('filter groups start expanded and expose the actual selected option', () => {
    const f = groupFixture();
    const tree = nodes(f.render());
    assert.equal(tree.find((node) => node.props?.accessibilityState?.expanded === true).props.accessibilityLabel, 'Account status');
    const selected = tree.find((node) => node.type?.name === 'FilterChip' && node.props.selected);
    assert.equal(selected.props.accessibilityLabel, 'Account status: Active');
});

test('collapse and reopen keep selection and never change filters', () => {
    const f = groupFixture();
    const header = () => nodes(f.render()).find((node) => node.props?.accessibilityLabel === 'Account status');
    header().props.onPress();
    const collapsed = nodes(f.render());
    assert.equal(header().props.accessibilityState.expanded, false);
    assert.equal(collapsed.some((node) => node.type === 'ScrollView'), false);
    assert.equal(collapsed.some((node) => node.type === 'Text' && node.props.children === 'Active'), true);
    header().props.onPress();
    assert.equal(header().props.accessibilityState.expanded, true);
    assert.equal(f.group.value, 'ACTIVE');
    assert.deepEqual(f.changes, []);
});

test('chip press passes the original filter value to the caller', () => {
    const f = groupFixture();
    const option = nodes(f.render()).find((node) => node.props?.accessibilityLabel === 'Account status: All');
    option.props.onPress();
    assert.deepEqual(f.changes, ['ALL']);
});

test('text-only tabs preserve selection semantics and callbacks', () => {
    const h = harness();
    const changes = [];
    const tabs = h.controls.ManagementListTabs({ value: 'rooms', options: [{ value: 'rooms', label: 'Rooms' }, { value: 'residents', label: 'Residents' }], onChange: (value) => changes.push(value) });
    const entries = nodes(tabs).filter((node) => node.type?.name === 'ListTab');
    const active = h.render(entries[0].type, entries[0].props);
    const inactive = h.render(entries[1].type, entries[1].props);
    assert.equal(active.props.accessibilityState.selected, true);
    assert.equal(inactive.props.accessibilityState.selected, false);
    assert.equal(nodes(active).some((node) => node.type === 'Ionicons'), false);
    inactive.props.onPress();
    assert.deepEqual(changes, ['residents']);
});
