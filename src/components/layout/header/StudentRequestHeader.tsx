import DormlyHeader from '@/components/layout/header/DormlyHeader';
import { useRouter } from 'expo-router';

interface StudentRequestHeaderProps {
    title: string;
    subtitle: string;
    color: string;
    onBack?: () => void;
}

export default function StudentRequestHeader({
    title,
    subtitle,
    onBack,
}: StudentRequestHeaderProps) {
    const router = useRouter();
    return (
        <DormlyHeader
            title={title}
            subtitle={subtitle}
            onBack={onBack ?? (() => router.back())}
        />
    );
}
