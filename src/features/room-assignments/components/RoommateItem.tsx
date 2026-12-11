import { useState } from 'react';
import { View, Text } from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';

interface RoommateItemProps {
    name: string;
    subtext?: string;
    avatar?: string | null;
    isVacant?: boolean;
}

export default function RoommateItem({
    name,
    subtext,
    avatar,
    isVacant = false,
}: RoommateItemProps) {
    const [failedAvatar, setFailedAvatar] = useState<string | null>(null);
    const avatarUri = avatar?.trim();
    const initials =
        name.trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => Array.from(part)[0])
            .join('')
            .toUpperCase() || '?';
    return (
        <View className="flex-row items-center">
            <View className="w-[42px] h-[42px] justify-center items-center mr-2.5">
                {isVacant ? (
                    <View className="w-full h-full rounded-full border border-dashed border-blue-500 items-center justify-center bg-white">
                        <Feather name="plus" size={18} color="#3B82F6" />
                    </View>
                ) : avatarUri && avatarUri !== failedAvatar ? (
                    <Image
                        source={{ uri: avatarUri }}
                        onError={() => setFailedAvatar(avatarUri)}
                        accessible={false}
                        style={{
                            width: '100%',
                            height: '100%',
                            borderRadius: 999,
                        }}
                        contentFit="cover"
                    />
                ) : (
                    <View className="w-full h-full rounded-full bg-[#EFF6FF] items-center justify-center">
                        <Text className="text-blue-600 font-bold text-[15px]">
                            {initials}
                        </Text>
                    </View>
                )}
            </View>

            <View className="flex-col flex-1 flex-shrink">
                <Text className="text-[13.5px] font-semibold text-[#1E293B]">
                    {name}
                </Text>
                {subtext ? (
                    <Text className="text-[11px] text-[#64748B] mt-0.5">
                        {subtext}
                    </Text>
                ) : null}
            </View>
        </View>
    );
}
