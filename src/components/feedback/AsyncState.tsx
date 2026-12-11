import ActionButton from '@/components/ui/ActionButton';
import {
    DormlyColors as colors,
    DormlyRadius,
    DormlySpacing,
    DormlyTypography,
} from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Text, View, type ViewProps } from 'react-native';
import type { BadgeTone } from '@/components/ui/SemanticBadge';

export interface FeedbackAction {
    label: string;
    onPress: () => void;
    accessibilityLabel?: string;
    disabled?: boolean;
    busy?: boolean;
}
export interface FeedbackMessageProps extends Omit<ViewProps, 'children'> {
    title: string;
    message?: string;
    action?: FeedbackAction;
    /** Caller opts in for meaningful transitions, rather than announcing every refetch. */
    announcement?: 'none' | 'polite';
    children?: never;
}
type Appearance = {
    tone: BadgeTone;
    icon: keyof typeof Ionicons.glyphMap;
    busy?: boolean;
};
const palette = {
    neutral: [colors.status.neutral, colors.status.onNeutral],
    info: [colors.status.info, colors.status.onInfo],
    success: [colors.status.success, colors.status.onSuccess],
    warning: [colors.status.warning, colors.status.onWarning],
    danger: [colors.status.danger, colors.status.onDanger],
} as const;

function StateMessage({
    title,
    message,
    action,
    announcement = 'none',
    style,
    tone,
    icon,
    busy = false,
    ...props
}: FeedbackMessageProps & Appearance) {
    const [backgroundColor, color] = palette[tone];
    return (
        <View
            {...props}
            style={[
                {
                    padding: DormlySpacing[16],
                    gap: DormlySpacing[12],
                    borderRadius: DormlyRadius.control,
                    backgroundColor,
                },
                style,
            ]}
        >
            <View
                accessibilityRole={
                    announcement === 'polite' ? 'alert' : undefined
                }
                accessibilityLiveRegion={announcement}
                accessibilityState={{ busy }}
                style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: DormlySpacing[12],
                }}
            >
                {busy ? (
                    <ActivityIndicator
                        color={colors.loading.indicator}
                        accessible={false}
                    />
                ) : (
                    <Ionicons
                        name={icon}
                        size={24}
                        color={color}
                        accessible={false}
                    />
                )}
                <View style={{ flex: 1, minWidth: 0, gap: DormlySpacing[8] }}>
                    <Text
                        accessibilityRole="header"
                        style={[DormlyTypography.section, { color }]}
                    >
                        {title}
                    </Text>
                    {message !== undefined ? (
                        <Text style={[DormlyTypography.supporting, { color }]}>
                            {message}
                        </Text>
                    ) : null}
                </View>
            </View>
            {action ? (
                <ActionButton
                    size="standard"
                    label={action.label}
                    onPress={action.onPress}
                    accessibilityLabel={
                        action.accessibilityLabel ?? action.label
                    }
                    variant="outline"
                    disabled={action.disabled}
                    busy={action.busy}
                    style={{ alignSelf: 'flex-start', maxWidth: '100%' }}
                />
            ) : null}
        </View>
    );
}

const asyncAppearances = {
    loading: { tone: 'neutral', icon: 'cloud-download-outline', busy: true },
    empty: { tone: 'neutral', icon: 'file-tray-outline' },
    'no-match': { tone: 'neutral', icon: 'search-outline' },
    error: { tone: 'danger', icon: 'cloud-offline-outline' },
    'refresh-error': { tone: 'warning', icon: 'refresh-outline' },
    stale: { tone: 'warning', icon: 'time-outline' },
    unavailable: { tone: 'neutral', icon: 'information-circle-outline' },
    forbidden: { tone: 'warning', icon: 'lock-closed-outline' },
    'not-found': { tone: 'neutral', icon: 'document-outline' },
} satisfies Record<string, Appearance>;
export type AsyncStateKind = keyof typeof asyncAppearances;
export type AsyncStateProps = FeedbackMessageProps & { kind: AsyncStateKind };
export type AsyncPresentation =
    | { variant?: 'legacy'; kind?: never; announcement?: never }
    | {
          variant: 'everyday';
          kind: AsyncStateKind;
          announcement?: 'none' | 'polite';
      };

/** Explicit display state only. Keep data, headers, filters and drafts in the parent. */
export default function AsyncState({ kind, ...props }: AsyncStateProps) {
    return <StateMessage {...props} {...asyncAppearances[kind]} />;
}

const operationAppearances = {
    pending: { tone: 'info', icon: 'time-outline', busy: true },
    success: { tone: 'success', icon: 'checkmark-circle-outline' },
    error: { tone: 'danger', icon: 'alert-circle-outline' },
    'validation-error': { tone: 'danger', icon: 'information-circle-outline' },
    conflict: { tone: 'warning', icon: 'sync-outline' },
    partial: { tone: 'warning', icon: 'warning-outline' },
    uncertain: { tone: 'warning', icon: 'help-circle-outline' },
} satisfies Record<string, Appearance>;
export type OperationState = keyof typeof operationAppearances;

/** The feature supplies an actual outcome and any exact retry. No timers, effects or dismissal. */
export function OperationFeedback({
    state,
    ...props
}: FeedbackMessageProps & { state: OperationState }) {
    return <StateMessage {...props} {...operationAppearances[state]} />;
}
