import {
    DormlyLayout,
    DormlyRadius,
    DormlyShadow,
    DormlySpacing,
    DormlyColors as colors,
    DormlyTypography as type,
} from '@/theme/theme';
import { type ViewStyle } from 'react-native';

export const body = { ...type.supporting, fontSize: 13, lineHeight: 18 } as const;

export const caption = { ...type.caption, fontSize: 12, lineHeight: 16 } as const;

export const card: ViewStyle = {
    padding: DormlySpacing[12],
    gap: DormlyLayout.itemGap,
    borderRadius: DormlyRadius.card,
    borderWidth: 1,
    borderColor: colors.status.info,
    backgroundColor: colors.surface.default,
    boxShadow: DormlyShadow.listItem.boxShadow,
};
