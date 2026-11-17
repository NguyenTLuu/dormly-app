import React, {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
} from 'react';
import {
    Keyboard,
    ScrollView,
    StyleSheet,
    TextInput,
    type KeyboardEvent,
    type ScrollViewInstance,
    type ScrollViewProps,
} from 'react-native';

/** Reserve only the part of this scroll viewport actually covered by the keyboard. */
export const KeyboardAwareScrollView = forwardRef<
    ScrollViewInstance,
    ScrollViewProps
>(function KeyboardAwareScrollView(
    {
        children,
        contentContainerStyle,
        onFocus,
        onBlur,
        onLayout,
        onContentSizeChange,
        horizontal,
        style,
        ...props
    },
    ref
) {
    const scroll = useRef<ScrollViewInstance>(null);
    const keyboardTop = useRef<number | null>(null);
    const focused =
        useRef<ReturnType<typeof TextInput.State.currentlyFocusedInput>>(
            undefined
        );
    const frame = useRef<number | null>(null);
    const [overlap, setOverlap] = useState(0);
    useImperativeHandle(ref, () => scroll.current!, []);
    const reveal = useCallback(() => {
        if (horizontal) return;
        if (frame.current !== null) cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            frame.current = null;
            const input = TextInput.State.currentlyFocusedInput();
            if (
                input &&
                input === focused.current &&
                keyboardTop.current !== null
            )
                scroll.current?.scrollResponderScrollNativeHandleToKeyboard(
                    input,
                    24,
                    true
                );
        });
    }, [horizontal]);
    const measure = useCallback(() => {
        if (horizontal) return;
        scroll.current
            ?.getNativeScrollRef()
            ?.measureInWindow((_x, y, _width, height) => {
                setOverlap(
                    keyboardTop.current === null
                        ? 0
                        : Math.max(0, y + height - keyboardTop.current)
                );
                reveal();
            });
    }, [horizontal, reveal]);
    useEffect(() => {
        if (horizontal) return;
        const show = (event: KeyboardEvent) => {
            keyboardTop.current = event.endCoordinates.screenY;
            measure();
        };
        const hide = () => {
            keyboardTop.current = null;
            setOverlap(0);
        };
        const subscriptions = [
            Keyboard.addListener('keyboardDidShow', show),
            Keyboard.addListener('keyboardWillChangeFrame', show),
            Keyboard.addListener('keyboardDidHide', hide),
        ];
        const metrics = Keyboard.metrics();
        if (metrics) {
            keyboardTop.current = metrics.screenY;
            measure();
        }
        return () => {
            subscriptions.forEach((subscription) => subscription.remove());
            if (frame.current !== null) cancelAnimationFrame(frame.current);
        };
    }, [horizontal, measure]);
    const content = StyleSheet.flatten(contentContainerStyle);
    const bottom =
        content?.paddingBottom ??
        content?.paddingVertical ??
        content?.padding ??
        0;
    return (
        <ScrollView
            {...props}
            ref={scroll}
            horizontal={horizontal}
            style={horizontal ? style : [{ flexShrink: 1 }, style]}
            keyboardShouldPersistTaps={
                props.keyboardShouldPersistTaps ?? 'handled'
            }
            keyboardDismissMode={props.keyboardDismissMode ?? 'on-drag'}
            automaticallyAdjustKeyboardInsets={false}
            contentContainerStyle={
                horizontal
                    ? contentContainerStyle
                    : [
                          contentContainerStyle,
                          {
                              paddingBottom:
                                  (typeof bottom === 'number' ? bottom : 0) +
                                  overlap +
                                  (overlap > 0 ? 24 : 0),
                          },
                      ]
            }
            onFocus={(event) => {
                focused.current = TextInput.State.currentlyFocusedInput();
                onFocus?.(event);
                reveal();
            }}
            onBlur={(event) => {
                focused.current = undefined;
                onBlur?.(event);
            }}
            onLayout={(event) => {
                onLayout?.(event);
                measure();
            }}
            onContentSizeChange={(width, height) => {
                onContentSizeChange?.(width, height);
                reveal();
            }}
        >
            {children}
        </ScrollView>
    );
});
