import { ButtonLabel, LabeledButton, type LegacyLabeledButtonProps } from '@/components/ui/ActionButton';

interface FunctionButtonProps extends Omit<LegacyLabeledButtonProps, 'size'> {
    children: React.ReactNode;
    label: string;
}

export default function FunctionButton({
    children,
    label,
    className,
    style,
    ...props
}: FunctionButtonProps) {
    return (
        <LabeledButton
            size="standard"
            className={`bg-gray-50 ${className ?? ''}`}
            style={style}
            {...props}
        >
            {children}
            <ButtonLabel className="mt-2">{label}</ButtonLabel>
        </LabeledButton>
    );
}
