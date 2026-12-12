const { jsx } = require('react/jsx-runtime');

function FilterChip({ label, count, selected, accessibilityLabel, ...props }) {
    const value = label.replace(/_/g, ' ').trim().toLowerCase();
    const text = value.charAt(0).toUpperCase() + value.slice(1);
    return jsx('Pressable', {
        ...props,
        accessibilityRole: 'radio',
        accessibilityLabel: accessibilityLabel ?? label,
        accessibilityState: { selected, checked: selected },
        children: jsx('Text', { children: count == null ? text : text + ' (' + count + ')' }),
    });
}

module.exports = { FilterChip, filterChipGap: 8 };
