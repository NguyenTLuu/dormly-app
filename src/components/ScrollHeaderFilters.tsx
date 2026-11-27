import { useEffect, useState, type PropsWithChildren } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Animated, {
    useAnimatedReaction,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Ionicons } from '@expo/vector-icons';
import {
    DormlyColors,
    DormlySpacing,
    DormlyTypography,
} from '@/constants/theme';
import { useHeaderPartKey, useScrollHeader } from './ScrollHeaderScope';

export default function ScrollHeaderFilters({
    children,
    label = 'Filters',
}: PropsWithChildren<{ label?: string }>) {
    const state = useScrollHeader();
    const fallback = useSharedValue(0),
        progress = state?.progress ?? fallback;
    const override = useSharedValue(false);
    const reduced = useReducedMotion();
    const compact = state?.compact ?? false;
    const [manualOpen, setManualOpen] = useState(false),
        [height, setHeight] = useState(0);
    const key = useHeaderPartKey(),
        register = state?.setBodyLoss;
    useEffect(() => {
        register?.(key, manualOpen ? 0 : Math.max(0, height - 48));
        return () => register?.(key, 0);
    }, [register, key, manualOpen, height]);
    useAnimatedReaction(
        () => progress.get() <= 0 && override.get(),
        (reset) => {
            if (reset) {
                override.set(false);
                scheduleOnRN(setManualOpen, false);
            }
        }
    );
    const rootStyle = useAnimatedStyle(() => ({
        height:
            48 * progress.get() +
            height * (override.get() ? 1 : 1 - progress.get()),
    }));
    const triggerStyle = useAnimatedStyle(() => ({
        height: 48 * progress.get(),
        opacity: reduced ? Number(progress.get() >= 0.5) : progress.get(),
    }));
    const clipStyle = useAnimatedStyle(() => ({
        height: height * (override.get() ? 1 : 1 - progress.get()),
        opacity: override.get() || reduced ? 1 : 1 - progress.get(),
    }));
    return (
        <Animated.View style={[{ overflow: 'hidden' }, rootStyle]}>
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
                    accessibilityLabel={label}
                    accessibilityState={{ expanded: !compact || manualOpen }}
                    onPress={() => {
                        const next = !override.get();
                        override.set(next);
                        setManualOpen(next);
                    }}
                    activeOpacity={0.7}
                    style={{
                        minHeight: 48,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: DormlySpacing[8],
                    }}
                >
                    <Ionicons
                        name="filter-outline"
                        size={18}
                        color={DormlyColors.action.onSecondary}
                        accessible={false}
                    />
                    <Text
                        style={[
                            DormlyTypography.supporting,
                            {
                                flex: 1,
                                color: DormlyColors.text.primary,
                                fontWeight: '600',
                            },
                        ]}
                    >
                        {label}
                    </Text>
                    <Ionicons
                        name={
                            !compact || manualOpen
                                ? 'chevron-up'
                                : 'chevron-down'
                        }
                        size={18}
                        color={DormlyColors.text.secondary}
                        accessible={false}
                    />
                </TouchableOpacity>
            </Animated.View>
            <Animated.View
                pointerEvents={compact && !manualOpen ? 'none' : 'auto'}
                accessibilityElementsHidden={compact && !manualOpen}
                importantForAccessibility={
                    compact && !manualOpen ? 'no-hide-descendants' : 'auto'
                }
                style={[{ overflow: 'hidden' }, clipStyle]}
            >
                <View
                    style={{ position: 'absolute', top: 0, left: 0, right: 0 }}
                >
                    <View
                        onLayout={(event) => {
                            const next = event.nativeEvent.layout.height;
                            setHeight((current) =>
                                Math.abs(current - next) < 0.5 ? current : next
                            );
                        }}
                    >
                        {children}
                    </View>
                </View>
            </Animated.View>
        </Animated.View>
    );
}
