import { View, type ViewProps } from 'react-native';

// Compatibility wrapper for existing pinned tabs. Collapse movement is now owned by
// the measured overlay scene, not nested layout animations or entering/exiting fades.
export function HeaderLayout(props: ViewProps) {
    return <View {...props} />;
}
