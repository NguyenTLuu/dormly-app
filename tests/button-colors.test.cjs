const { test } = require('node:test');
const assert = require('node:assert/strict');
const { DormlyButtonColorRecipes, resolveButtonColors } = require('../src/theme/button-colors.ts');

const clear = 'transparent';
const white = '#FFFFFF';
const families = ['blue', 'green', 'red', 'slate', 'amber', 'orange'];

// Approved values, independent of the runtime tokens.
// Each row gives default background, foreground, border, pressed background, pressed border.
const expected = {
    primary: [
        ['#2563EB', white, '#2563EB', '#1D4ED8', '#1D4ED8'],
        ['#15803D', white, '#15803D', '#166534', '#166534'],
        ['#B91C1C', white, '#B91C1C', '#991B1B', '#991B1B'],
        ['#475569', white, '#475569', '#334155', '#334155'],
        ['#B45309', white, '#B45309', '#92400E', '#92400E'],
        ['#C2410C', white, '#C2410C', '#9A3412', '#9A3412'],
    ],
    saturated: [
        ['#DBEAFE', '#1E40AF', '#93C5FD', '#BFDBFE', '#60A5FA'],
        ['#DCFCE7', '#166534', '#86EFAC', '#BBF7D0', '#4ADE80'],
        ['#FEE2E2', '#991B1B', '#FCA5A5', '#FECACA', '#F87171'],
        ['#F1F5F9', '#334155', '#CBD5E1', '#E2E8F0', '#94A3B8'],
        ['#FEF3C7', '#92400E', '#FCD34D', '#FDE68A', '#F59E0B'],
        ['#FFEDD5', '#9A3412', '#FDBA74', '#FED7AA', '#FB923C'],
    ],
    outline: [
        [white, '#1D4ED8', '#93C5FD', '#EFF6FF', '#60A5FA'],
        [white, '#15803D', '#86EFAC', '#F0FDF4', '#4ADE80'],
        [white, '#B91C1C', '#FCA5A5', '#FEF2F2', '#F87171'],
        [white, '#475569', '#B8C5D5', '#F8FAFC', '#94A3B8'],
        [white, '#92400E', '#FCD34D', '#FFFBEB', '#F59E0B'],
        [white, '#C2410C', '#FDBA74', '#FFF7ED', '#FB923C'],
    ],
    borderless: [
        ['#E8F0FE', '#1D4ED8', clear, '#DBEAFE', clear],
        ['#E6F4EA', '#166534', clear, '#DCFCE7', clear],
        ['#FCE8E8', '#B91C1C', clear, '#FEE2E2', clear],
        ['#EEF2F6', '#475569', clear, '#E2E8F0', clear],
        ['#FFF4D6', '#92400E', clear, '#FEF3C7', clear],
        ['#FFF7ED', '#9A3412', clear, '#FFEDD5', clear],
    ],
    ghost: ['#1D4ED8', '#15803D', '#B91C1C', '#475569', '#92400E', '#C2410C']
        .map((foreground) => [clear, foreground, clear, clear, clear]),
};

test('button token matrix has exactly the 30 supported style-family pairs', () => {
    assert.deepEqual(Object.keys(DormlyButtonColorRecipes).sort(), Object.keys(expected).sort());
    for (const recipes of Object.values(DormlyButtonColorRecipes)) {
        assert.deepEqual(Object.keys(recipes).sort(), [...families].sort());
    }
});

for (const [style, rows] of Object.entries(expected)) {
    test(`${style}: exact idle and pressed recipes in all five families`, () => {
        const borderWidth = ['borderless', 'ghost'].includes(style) ? 0 : 1;
        for (const [index, family] of families.entries()) {
            const [background, foreground, border, pressedBackground, pressedBorder] = rows[index];
            const idle = { background, foreground, iconColor: foreground, border, borderWidth, contentOpacity: 1, unavailable: false };
            assert.deepEqual(resolveButtonColors(style, family), idle, family);
            assert.deepEqual(resolveButtonColors(style, family, { pressed: true }), {
                ...idle,
                background: pressedBackground,
                border: pressedBorder,
                contentOpacity: style === 'ghost' ? 0.6 : 1,
            }, family);
            assert.deepEqual(resolveButtonColors(style, family, { pressed: false }), idle, family);
        }
    });

    test(`${style}: disabled and loading override pressed without changing border width`, () => {
        const borderWidth = ['borderless', 'ghost'].includes(style) ? 0 : 1;
        for (const [index, family] of families.entries()) {
            for (const state of [{ disabled: true }, { busy: true }, { busy: true, disabled: true }]) {
                const isGhost = style === 'ghost';
                const foreground = isGhost ? rows[index][1] : '#475569';
                const locked = {
                    background: isGhost ? clear : '#E2E8F0',
                    foreground,
                    iconColor: foreground,
                    border: borderWidth === 1 ? '#B8C5D5' : clear,
                    borderWidth,
                    contentOpacity: isGhost && state.disabled ? 0.4 : 1,
                    unavailable: true,
                };
                assert.deepEqual(resolveButtonColors(style, family, state), locked, family);
                assert.deepEqual(resolveButtonColors(style, family, { ...state, pressed: true }), locked, family);
            }
        }
    });
}
