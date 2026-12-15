import { DormlyColors as colors } from '@/theme/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

export type IncidentFieldIcon = keyof typeof MaterialCommunityIcons.glyphMap;

export default function IncidentFieldHeading({
    title, hint, icon, nativeID,
}: {
    title: string;
    hint?: string;
    icon: IncidentFieldIcon;
    nativeID?: string;
}) {
    return (
        <View className="flex-row items-start gap-dormly-8">
            <MaterialCommunityIcons name={icon} size={18} color={colors.action.primary} accessible={false} />
            <View className="min-w-0 flex-1">
                <Text nativeID={nativeID} accessibilityRole="header" className="text-[14px] leading-[20px] font-semibold text-dormly-text-primary">
                    {title}
                </Text>
                {hint ? (
                    <Text className="text-[12px] leading-[16px] text-dormly-text-secondary">
                        {hint}
                    </Text>
                ) : null}
            </View>
        </View>
    );
}
