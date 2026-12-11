import {
    cloneElement,
    createElement,
    forwardRef,
    isValidElement,
    type ReactElement,
} from 'react';
import {
    View,
    type FlatListProps,
    type RefreshControlProps,
    type ScrollViewInstance,
} from 'react-native';
import { cssInterop } from 'nativewind';
import type { KeyboardAwareScrollViewProps } from 'react-native-keyboard-controller';
import Animated, {
    useAnimatedScrollHandler,
    useAnimatedStyle,
    useSharedValue,
} from 'react-native-reanimated';
import { KeyboardAwareScrollView } from '@/components/forms/KeyboardAwareScrollView';
import { useScrollHeader } from './ScrollHeaderScope';
import { canStartRefresh, shiftStickyIndices } from '@/components/layout/header/header-collapse';

const KeyboardScroll = Animated.createAnimatedComponent(
    KeyboardAwareScrollView
);
cssInterop(KeyboardScroll, { className: 'style' });
cssInterop(Animated.ScrollView, { className: 'style' });
cssInterop(Animated.FlatList, { className: 'style' });

function useSceneScroll() {
    const state = useScrollHeader();
    const fallbackY = useSharedValue(0),
        fallbackRefresh = useSharedValue(true);
    const scrollY = state?.scrollY ?? fallbackY;
    const refreshAllowed = state?.refreshAllowed ?? fallbackRefresh;
    const progress = state?.progress;
    const handler = useAnimatedScrollHandler({
        onBeginDrag: (event) => {
            refreshAllowed.set(
                canStartRefresh(event.contentOffset.y, progress?.get() ?? 0)
            );
        },
        onScroll: (event) => {
            scrollY.set(
                Number.isFinite(event.contentOffset.y)
                    ? Math.max(0, event.contentOffset.y)
                    : 0
            );
        },
    });
    const minimum = state?.chromeMinimum,
        distance = state?.distance,
        bodyLoss = state?.bodyLoss;
    const viewportStyle = useAnimatedStyle(() => ({
        marginTop: minimum?.get() ?? 0,
    }));
    const spacerStyle = useAnimatedStyle(() => ({
        height: distance?.get() ?? 0,
    }));
    // Inline filters may shrink, but compensation keeps content extent stable while dragging.
    const footerStyle = useAnimatedStyle(() => ({
        height: (bodyLoss?.get() ?? 0) * (progress?.get() ?? 0),
    }));
    function guardRefresh(
        control: ReactElement<RefreshControlProps> | undefined
    ) {
        if (!state || !isValidElement<RefreshControlProps>(control))
            return control;
        return cloneElement(control, {
            progressViewOffset:
                control.props.progressViewOffset ?? state?.geometry.distance,
            onRefresh: () => {
                if (refreshAllowed.get() && control.props.enabled !== false)
                    control.props.onRefresh?.();
            },
        });
    }
    return {
        state,
        handler,
        viewportStyle,
        spacerStyle,
        footerStyle,
        guardRefresh,
    };
}

export const HeaderScrollView = forwardRef<
    ScrollViewInstance,
    Omit<KeyboardAwareScrollViewProps, 'onScroll'> & { keyboardAware?: boolean }
>(function HeaderScrollView(
    {
        keyboardAware = false,
        children,
        stickyHeaderIndices,
        refreshControl,
        ...props
    },
    ref
) {
    const scene = useSceneScroll();
    const Host = keyboardAware ? KeyboardScroll : Animated.ScrollView;
    return (
        <Animated.View style={[{ flex: 1 }, scene.viewportStyle]}>
            <Host
                {...props}
                ref={ref}
                style={[{ flex: 1 }, props.style]}
                onScroll={scene.handler}
                scrollEventThrottle={16}
                stickyHeaderIndices={
                    scene.state
                        ? shiftStickyIndices(stickyHeaderIndices)
                        : stickyHeaderIndices
                }
                refreshControl={scene.guardRefresh(refreshControl)}
            >
                {scene.state ? (
                    <Animated.View
                        pointerEvents="none"
                        style={scene.spacerStyle}
                    />
                ) : null}
                {children}
                {scene.state ? (
                    <Animated.View
                        pointerEvents="none"
                        style={scene.footerStyle}
                    />
                ) : null}
            </Host>
        </Animated.View>
    );
});

function listSlot(value: FlatListProps<unknown>['ListHeaderComponent']) {
    if (isValidElement(value)) return value;
    return typeof value === 'function' ? createElement(value) : null;
}

export function HeaderFlatList<T>({
    ListHeaderComponent,
    ListFooterComponent,
    stickyHeaderIndices,
    refreshControl,
    ...props
}: Omit<FlatListProps<T>, 'onScroll' | 'CellRendererComponent'>) {
    const scene = useSceneScroll();
    return (
        <Animated.View style={[{ flex: 1 }, scene.viewportStyle]}>
            <Animated.FlatList
                {...props}
                style={[{ flex: 1 }, props.style]}
                onScroll={scene.handler}
                scrollEventThrottle={16}
                refreshControl={scene.guardRefresh(refreshControl)}
                stickyHeaderIndices={
                    scene.state && !ListHeaderComponent
                        ? shiftStickyIndices(stickyHeaderIndices)
                        : stickyHeaderIndices
                }
                ListHeaderComponent={
                    scene.state ? (
                        <View>
                            <Animated.View
                                pointerEvents="none"
                                style={scene.spacerStyle}
                            />
                            {listSlot(ListHeaderComponent)}
                        </View>
                    ) : (
                        ListHeaderComponent
                    )
                }
                ListFooterComponent={
                    scene.state ? (
                        <View>
                            {listSlot(ListFooterComponent)}
                            <Animated.View
                                pointerEvents="none"
                                style={scene.footerStyle}
                            />
                        </View>
                    ) : (
                        ListFooterComponent
                    )
                }
            />
        </Animated.View>
    );
}
