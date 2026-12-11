const React = require('react');

/** Keep API/domain harnesses independent of the separately tested native scroll runtime. */
module.exports = function headerShellMocks(mocks = {}) {
    const native = mocks['react-native'] ?? {};
    const passthrough = ({ children }) =>
        React.createElement(React.Fragment, null, children);
    return {
        '@/components/layout/header/HeaderChrome': { __esModule: true, default: passthrough },
        '@/components/layout/header/HeaderMotion': {
            HeaderLayout: passthrough,
            headerFadeIn: undefined,
            headerFadeOut: undefined,
            headerLayoutTransition: undefined,
        },
        'react-native-reanimated': {
            __esModule: true,
            useSharedValue(initial) {
                let current = initial;
                return {
                    get: () => current,
                    set: (next) => {
                        current = next;
                    },
                };
            },
            useAnimatedStyle: (fn) => fn(),
            useReducedMotion: () => false,
            interpolate: (value, input, output) =>
                output[0] +
                (output[1] - output[0]) *
                    Math.min(
                        1,
                        Math.max(0, (value - input[0]) / (input[1] - input[0]))
                    ),
            default: {
                View: native.View ?? 'View',
                Text: native.Text ?? 'Text',
            },
        },
        '@/components/manager-management/ListRefreshButton': {
            __esModule: true,
            default: ({ onPress, busy }) =>
                React.createElement(
                    native.TouchableOpacity ?? 'TouchableOpacity',
                    {
                        onPress,
                        disabled: Boolean(busy),
                        accessibilityRole: 'button',
                        accessibilityLabel: 'Refresh list',
                        accessibilityState: {
                            busy: Boolean(busy),
                            disabled: Boolean(busy),
                        },
                    },
                    'Refresh'
                ),
        },
        '@/components/layout/header/ScrollHeaderScope': {
            ScrollHeaderScope: passthrough,
            useScrollHeader: () => ({
                compact: false,
                filtersOpen: false,
                setCompact() {},
                setFiltersOpen() {},
            }),
        },
        '@/components/layout/header/HeaderScrollView': {
            HeaderScrollView:
                mocks['@/components/forms/KeyboardAwareScrollView']
                    ?.KeyboardAwareScrollView ??
                native.ScrollView ??
                'ScrollView',
            HeaderFlatList: native.FlatList ?? 'FlatList',
        },
        '@/components/layout/header/ScrollHeaderFilters': {
            __esModule: true,
            default: passthrough,
        },
        '@/components/layout/header/ScrollHeaderControls': {
            __esModule: true,
            default: ({ search, filters }) =>
                React.createElement(React.Fragment, null, search, filters),
        },
    };
};
