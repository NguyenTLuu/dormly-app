/** Geometry shared by the UI worklets and the code-level regression tests. */
export function collapseProgress(offset: number, distance: number) {
    'worklet';
    if (!Number.isFinite(offset) || !Number.isFinite(distance) || distance <= 0)
        return 0;
    return Math.min(1, Math.max(0, offset / distance));
}

export function headerGeometry(
    headerMin: number,
    headerMax: number,
    fixed: number,
    controlsMin: number,
    controlsMax: number
) {
    'worklet';
    const minimum =
        Math.max(0, headerMin) + Math.max(0, fixed) + Math.max(0, controlsMin);
    const distance =
        Math.max(0, headerMax - headerMin) +
        Math.max(0, controlsMax - controlsMin);
    return { minimum, distance, maximum: minimum + distance };
}

export function shiftStickyIndices(indices?: readonly number[]) {
    return indices?.map((index) => index + 1);
}

export function canStartRefresh(offset: number, progress: number) {
    'worklet';
    return offset <= 0 && progress <= 0;
}
