import SectionCard from '@/components/ui/SectionCard';
import { ActiveStudentIncidents } from '@/features/incidents/screens/StudentIncidents';
import { DormlyColors as colors, DormlyPrimitives } from '@/theme/theme';
import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export default function HomeIncidentsStatus() {
    return (
        <SectionCard
            variant="grouped"
            className="gap-dormly-8"
            style={{
                padding: 12,
                backgroundColor: colors.status.info,
                borderWidth: 1,
                borderColor: colors.surface.default,
            }}
        >
            <View
                pointerEvents="none"
                accessible={false}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                className="absolute inset-0 items-end justify-end overflow-hidden rounded-dormly-grouped-surface"
            >
                <Svg
                    width="60%"
                    height="72%"
                    viewBox="0 0 216 100"
                    preserveAspectRatio="none"
                >
                    <Path
                        d="M 0 100 C 103 100 139 5 216 3 V 100 Z"
                        fill={DormlyPrimitives.color.blue[100]}
                    />
                    <Path
                        d="M 69 100 C 137 91 160 49 216 57 V 100 Z"
                        fill={DormlyPrimitives.color.blue[200]}
                        opacity={0.52}
                    />
                </Svg>
            </View>
            <View className="flex-row items-center gap-dormly-8">
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-dormly-status-warning">
                    <Ionicons
                        name="warning-outline"
                        size={18}
                        color={colors.status.onWarning}
                        accessible={false}
                    />
                </View>
                <Text
                    accessibilityRole="header"
                    className="min-w-0 flex-1 text-[14px] leading-5 font-semibold text-dormly-text-primary"
                >
                    Dormitory incidents
                </Text>
            </View>
            <ActiveStudentIncidents homeAction />
        </SectionCard>
    );
}
