import { cssInterop } from 'nativewind';
import { forwardRef, useCallback } from 'react';
import { Platform, ScrollView, type ScrollViewInstance } from 'react-native';
import {
    KeyboardAwareScrollView as ControllerScrollView,
    type KeyboardAwareScrollViewProps,
    type KeyboardAwareScrollViewRef,
} from 'react-native-keyboard-controller';

// Resolve NativeWind classes before handing styles to the third-party component.
cssInterop(ControllerScrollView, { className: 'style' });

/** One keyboard owner: native focus tracking + Reanimated keyboard-synced scrolling. */
export const KeyboardAwareScrollView = forwardRef<
    ScrollViewInstance,
    KeyboardAwareScrollViewProps
>(function KeyboardAwareScrollView(
    {
        horizontal,
        style,
        keyboardShouldPersistTaps = 'handled',
        keyboardDismissMode = 'on-drag',
        bottomOffset = 24,
        enabled = true,
        mode = 'insets',
        extraKeyboardSpace,
        disableScrollOnKeyboardHide,
        ScrollViewComponent,
        ...props
    },
    ref
) {
    const setControllerRef = useCallback(
        (node: KeyboardAwareScrollViewRef | null) => {
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
        },
        [ref]
    );
    const sharedProps = {
        ...props,
        ref,
        horizontal,
        style: horizontal ? style : [{ flexShrink: 1 }, style],
        keyboardShouldPersistTaps,
        keyboardDismissMode,
        automaticallyAdjustKeyboardInsets: false,
    };

    // Horizontal option lists and web keep ordinary scrolling; no keyboard inset owner.
    if (horizontal || Platform.OS === 'web')
        return <ScrollView {...sharedProps} />;

    return (
        <ControllerScrollView
            {...sharedProps}
            ref={setControllerRef}
            enabled={enabled}
            bottomOffset={bottomOffset}
            mode={mode}
            extraKeyboardSpace={extraKeyboardSpace}
            disableScrollOnKeyboardHide={disableScrollOnKeyboardHide}
            ScrollViewComponent={ScrollViewComponent}
        />
    );
});
