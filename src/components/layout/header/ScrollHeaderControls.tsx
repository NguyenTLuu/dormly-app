import { useEffect, useState, type ReactNode } from 'react';
import {
    ScrollView,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import Animated, {
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { DormlyLayout, DormlyColors, DormlyRadius } from '@/theme/theme';
import { useScrollHeader } from './ScrollHeaderScope';

export default function ScrollHeaderControls({
    search,
    filters,
}: {
    search: ReactNode;
    filters: ReactNode;
}) {
    const state = useScrollHeader();
    const fallback = useSharedValue(0),
        progress = state?.progress ?? fallback;
    const reduced = useReducedMotion();
    const compact = state?.compact ?? false,
        open = state?.filtersOpen ?? false;
    const { height } = useWindowDimensions();
    const [searchHeight, setSearchHeight] = useState(48);
    const [contentHeight, setContentHeight] = useState(0);
    const filterHeight = filters ? Math.min(contentHeight, height * 0.32) : 0;
    const extra = filters ? filterHeight + 8 : 0;
    const minimum = searchHeight + 8;
    const register = state?.setControlsRange;
    useEffect(() => {
        register?.(minimum, minimum + extra);
    }, [register, minimum, extra]);
    useEffect(() => () => register?.(0, 0), [register]);
    const rootStyle = useAnimatedStyle(() => ({
        height: minimum + extra * (open ? 1 : 1 - progress.get()),
    }));
    const triggerStyle = useAnimatedStyle(() => ({
        width: 48 * progress.get(),
        marginLeft: 8 * progress.get(),
        opacity: reduced ? Number(progress.get() >= 0.5) : progress.get(),
    }));
    const filterStyle = useAnimatedStyle(() => ({
        height: extra * (open ? 1 : 1 - progress.get()),
        opacity: open || reduced ? 1 : 1 - progress.get(),
    }));
    return (
        <Animated.View
            style={[
                { paddingHorizontal: DormlyLayout.screen, backgroundColor: DormlyColors.background.screen },
                rootStyle,
            ]}
        >
            <View
                onLayout={(event) => {
                    const next = event.nativeEvent.layout.height;
                    setSearchHeight((current) =>
                        Math.abs(current - next) < 0.5 ? current : next
                    );
                }}
                style={{ flexDirection: 'row', alignItems: 'center' }}
            >
                <View style={{ flex: 1, minWidth: 0 }}>{search}</View>
                {filters ? (
                    <Animated.View
                        pointerEvents={compact ? 'auto' : 'none'}
                        accessibilityElementsHidden={!compact}
                        importantForAccessibility={
                            compact ? 'auto' : 'no-hide-descendants'
                        }
                        style={[{ overflow: 'hidden' }, triggerStyle]}
                    >
                        <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={
                                open ? 'Hide filters' : 'Show filters'
                            }
                            accessibilityState={{ expanded: open }}
                            onPress={() => state?.setFiltersOpen(!open)}
                            activeOpacity={0.7}
                            style={{
                                height: 48,
                                width: 48,
                                alignItems: 'center',
                                justifyContent: 'center',
                                backgroundColor:
                                    DormlyColors.selection.background,
                                borderRadius: DormlyRadius.button,
                            }}
                        >
                            <Ionicons
                                name="filter-outline"
                                size={23}
                                color={DormlyColors.selection.foreground}
                                accessible={false}
                            />
                        </TouchableOpacity>
                    </Animated.View>
                ) : null}
            </View>
            <Animated.View
                pointerEvents={compact && !open ? 'none' : 'auto'}
                accessibilityElementsHidden={compact && !open}
                importantForAccessibility={
                    compact && !open ? 'no-hide-descendants' : 'auto'
                }
                style={[{ overflow: 'hidden' }, filterStyle]}
            >
                <View
                    style={{ position: 'absolute', top: 8, left: 0, right: 0 }}
                >
                    <ScrollView
                        nestedScrollEnabled
                        keyboardShouldPersistTaps="handled"
                        onContentSizeChange={(_width, next) =>
                            setContentHeight((current) =>
                                Math.abs(current - next) < 0.5 ? current : next
                            )
                        }
                        style={{
                            height: filterHeight,
                            maxHeight: height * 0.32,
                        }}
                    >
                        {filters}
                    </ScrollView>
                </View>
            </Animated.View>
        </Animated.View>
    );
}
