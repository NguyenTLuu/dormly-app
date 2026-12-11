import {
    createContext,
    useCallback,
    useContext,
    useId,
    useMemo,
    useRef,
    useState,
    type PropsWithChildren,
} from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
    useAnimatedReaction,
    useDerivedValue,
    useSharedValue,
    type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { collapseProgress, headerGeometry } from '@/components/layout/header/header-collapse';

type Range = { minimum: number; maximum: number };
type Metrics = {
    header: Range;
    controls: Range;
    fixed: Record<string, number>;
    body: Record<string, number>;
};
type HeaderState = {
    compact: boolean;
    filtersOpen: boolean;
    setFiltersOpen: (open: boolean) => void;
    progress: SharedValue<number>;
    scrollY: SharedValue<number>;
    chromeMinimum: SharedValue<number>;
    distance: SharedValue<number>;
    bodyLoss: SharedValue<number>;
    refreshAllowed: SharedValue<boolean>;
    geometry: ReturnType<typeof headerGeometry>;
    setHeaderRange: (minimum: number, maximum: number) => void;
    setControlsRange: (minimum: number, maximum: number) => void;
    setFixedHeight: (key: string, height: number) => void;
    setBodyLoss: (key: string, height: number) => void;
};
const HeaderContext = createContext<HeaderState | null>(null);

export function ScrollHeaderScope({ children }: PropsWithChildren) {
    const insets = useSafeAreaInsets();
    const initial = {
        header: { minimum: insets.top + 56, maximum: insets.top + 124 },
        controls: { minimum: 0, maximum: 0 },
        fixed: {},
        body: {},
    };
    const metrics = useRef<Metrics>(initial);
    const [geometry, setGeometry] = useState(() =>
        headerGeometry(initial.header.minimum, initial.header.maximum, 0, 0, 0)
    );
    const scrollY = useSharedValue(0);
    const distance = useSharedValue(geometry.distance);
    const chromeMinimum = useSharedValue(geometry.minimum);
    const bodyLoss = useSharedValue(0);
    const refreshAllowed = useSharedValue(true);
    const progress = useDerivedValue(() =>
        collapseProgress(scrollY.get(), distance.get())
    );
    const [compact, setCompact] = useState(false);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const syncCompatibility = useCallback((next: boolean) => {
        setCompact(next);
    }, []);
    // Boolean consumers only need accessibility / explicit filter-button state. It never drives geometry.
    useAnimatedReaction(
        () => progress.get() >= 0.5,
        (next, previous) => {
            if (previous !== null && next !== previous)
                scheduleOnRN(syncCompatibility, next);
        }
    );
    // Close an explicit compact filter override only when fully expanded.
    // Resetting it at the compatibility midpoint would jump the visible filter height.
    useAnimatedReaction(
        () => progress.get() <= 0 && filtersOpen,
        (reset) => {
            if (reset) scheduleOnRN(setFiltersOpen, false);
        }
    );
    const publish = useCallback(() => {
        const value = metrics.current;
        const next = headerGeometry(
            value.header.minimum,
            value.header.maximum,
            Object.values(value.fixed).reduce((sum, height) => sum + height, 0),
            value.controls.minimum,
            value.controls.maximum
        );
        distance.set(next.distance);
        chromeMinimum.set(next.minimum);
        bodyLoss.set(
            Object.values(value.body).reduce((sum, loss) => sum + loss, 0)
        );
        setGeometry((current) =>
            current.minimum === next.minimum &&
            current.distance === next.distance
                ? current
                : next
        );
    }, [distance, chromeMinimum, bodyLoss]);
    const setHeaderRange = useCallback(
        (minimum: number, maximum: number) => {
            if (
                Math.abs(metrics.current.header.minimum - minimum) < 0.5 &&
                Math.abs(metrics.current.header.maximum - maximum) < 0.5
            )
                return;
            metrics.current.header = { minimum, maximum };
            publish();
        },
        [publish]
    );
    const setControlsRange = useCallback(
        (minimum: number, maximum: number) => {
            if (
                Math.abs(metrics.current.controls.minimum - minimum) < 0.5 &&
                Math.abs(metrics.current.controls.maximum - maximum) < 0.5
            )
                return;
            metrics.current.controls = { minimum, maximum };
            publish();
        },
        [publish]
    );
    const setFixedHeight = useCallback(
        (key: string, height: number) => {
            if (Math.abs((metrics.current.fixed[key] ?? 0) - height) < 0.5)
                return;
            metrics.current.fixed[key] = height;
            publish();
        },
        [publish]
    );
    const setBodyLoss = useCallback(
        (key: string, height: number) => {
            if (Math.abs((metrics.current.body[key] ?? 0) - height) < 0.5)
                return;
            metrics.current.body[key] = height;
            publish();
        },
        [publish]
    );
    const value = useMemo(
        () => ({
            compact,
            filtersOpen,
            setFiltersOpen,
            progress,
            scrollY,
            distance,
            chromeMinimum,
            bodyLoss,
            refreshAllowed,
            geometry,
            setHeaderRange,
            setControlsRange,
            setFixedHeight,
            setBodyLoss,
        }),
        [
            compact,
            filtersOpen,
            progress,
            scrollY,
            distance,
            chromeMinimum,
            bodyLoss,
            refreshAllowed,
            geometry,
            setHeaderRange,
            setControlsRange,
            setFixedHeight,
            setBodyLoss,
        ]
    );
    return (
        <HeaderContext.Provider value={value}>
            <View style={{ flex: 1 }}>{children}</View>
        </HeaderContext.Provider>
    );
}

export function useScrollHeader() {
    return useContext(HeaderContext);
}
export function useHeaderPartKey() {
    return useId();
}
