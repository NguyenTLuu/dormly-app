import { DormlyColors, DormlyRadius } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, TouchableOpacity, View } from 'react-native';

// Match the existing Requests Tickets / Resident Documents category accents.
const categoryColors = {
    blue: {
        foreground: DormlyColors.selection.foreground,
        border: DormlyColors.selection.background,
    },
    orange: { foreground: '#9A3412', border: '#FED7AA' },
    purple: { foreground: '#6B21A8', border: '#E9D5FF' },
};

export default function ListRefreshButton({
    onPress,
    busy = false,
    tone = 'blue',
}: {
    onPress: () => void;
    busy?: boolean;
    tone?: keyof typeof categoryColors;
}) {
    const colors = categoryColors[tone];
    return (
        <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Refresh list"
            accessibilityHint={
                busy ? 'Refreshing list' : 'Load the latest list data'
            }
            accessibilityState={{ busy, disabled: busy }}
            disabled={busy}
            onPress={onPress}
            activeOpacity={0.7}
            style={{
                minHeight: 48,
                minWidth: 48,
                width: 48,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: busy ? 0.65 : 1,
            }}
        >
            <View
                style={{
                    width: 36,
                    height: 36,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: DormlyRadius.button,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: DormlyColors.surface.default,
                    boxShadow: '0px 1px 4px rgba(15, 23, 42, 0.06)',
                }}
            >
                {busy ? (
                    <ActivityIndicator
                        size="small"
                        color={colors.foreground}
                        accessible={false}
                    />
                ) : (
                    <Ionicons
                        name="refresh-outline"
                        size={18}
                        color={colors.foreground}
                        accessible={false}
                    />
                )}
            </View>
        </TouchableOpacity>
    );
}
