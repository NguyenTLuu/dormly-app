import {
    Children,
    isValidElement,
    useEffect,
    type PropsWithChildren,
} from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useHeaderPartKey, useScrollHeader } from './ScrollHeaderScope';
import ScrollHeaderControls from './ScrollHeaderControls';

function FixedChromePart({ children }: PropsWithChildren) {
    const state = useScrollHeader();
    const key = useHeaderPartKey();
    const register = state?.setFixedHeight;
    useEffect(() => () => register?.(key, 0), [register, key]);
    return (
        <View
            onLayout={(event) =>
                register?.(key, event.nativeEvent.layout.height)
            }
        >
            {children}
        </View>
    );
}

/** Overlay sibling of the stable scroll viewport. First child is the existing header. */
export default function HeaderChrome({ children }: PropsWithChildren) {
    const progress = useScrollHeader()?.progress;
    const shadowStyle = useAnimatedStyle(() => ({
        opacity: Math.min(1, Math.max(0, 2 * (progress?.get() ?? 0) - 1)),
    }));
    return (
        <View
            pointerEvents="box-none"
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                zIndex: 20,
            }}
        >
            {Children.toArray(children).map((child, index) =>
                index === 0 ||
                (isValidElement(child) &&
                    child.type === ScrollHeaderControls) ? (
                    child
                ) : (
                    <FixedChromePart
                        key={
                            isValidElement(child) ? (child.key ?? index) : index
                        }
                    >
                        {child}
                    </FixedChromePart>
                )
            )}
            <Animated.View
                testID="collapsed-header-shadow"
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={[StyleSheet.absoluteFill, shadowStyle]}
            >
                <View style={styles.bottomBorder} />
                <LinearGradient
                    colors={[
                        'rgba(100,116,139,0.6)',
                        'rgba(100,116,139,0.25)',
                        'rgba(100,116,139,0)',
                    ]}
                    locations={[0, 0.4, 1]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={styles.shadow}
                />
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    bottomBorder: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(25,75,140,0.1)',
    },
    shadow: { position: 'absolute', left: 0, right: 0, top: '100%', height: 8 },
});
