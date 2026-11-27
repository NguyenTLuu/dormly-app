import {
    Children,
    isValidElement,
    useEffect,
    type PropsWithChildren,
} from 'react';
import { View } from 'react-native';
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
        </View>
    );
}
