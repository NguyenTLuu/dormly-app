import type { ResidentProfileData } from '@/features/residents/resident-profile.types';
import type { ResidentDocument } from '@/features/residents/manager-resident.types';
import { DormlyColors as colors } from '@/theme/theme';
import type { ReactNode } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import {
    ResidentSection,
    ResidentDocumentRow,
    residentDetailType,
} from '@/features/residents/components/ResidentDetailContent';
import { FactDivider, RoomDetailFact } from '@/features/rooms/components/RoomDetailContent';

function ProfileFactPair({
    first,
    second,
}: {
    first: ReactNode;
    second: ReactNode;
}) {
    const { width, fontScale } = useWindowDimensions();
    const stack = width < 360 || fontScale > 1.3;
    return (
        <View style={{ flexDirection: stack ? 'column' : 'row', gap: 12 }}>
            {first}
            <FactDivider stacked={stack} />
            {second}
        </View>
    );
}

export default function ResidentProfileSections({
    profile,
    onViewDocument,
}: {
    profile: ResidentProfileData;
    onViewDocument: (document: ResidentDocument) => void;
}) {
    const academic = profile.academic;
    return (
        <View className="gap-dormly-12">
            <ResidentSection title="Academic profile" icon="school-outline">
                {academic ? (
                    <View style={{ gap: 10 }}>
                        <ProfileFactPair
                            first={
                                <RoomDetailFact
                                    icon="card-outline"
                                    label="Student code"
                                    value={
                                        academic.studentCode || 'Not provided'
                                    }
                                    selectable
                                />
                            }
                            second={
                                <RoomDetailFact
                                    icon="id-card-outline"
                                    label="Identity number"
                                    value={
                                        academic.identityNumber ||
                                        'Not provided'
                                    }
                                    selectable
                                />
                            }
                        />
                        <FactDivider stacked />
                        <ProfileFactPair
                            first={
                                <RoomDetailFact
                                    icon="book-outline"
                                    label="Major"
                                    value={academic.major || 'Not provided'}
                                    selectable
                                />
                            }
                            second={
                                <RoomDetailFact
                                    icon="calendar-outline"
                                    label="Study period"
                                    value={
                                        academic.startYear || academic.endYear
                                            ? `${academic.startYear ?? '—'} – ${academic.endYear ?? '—'}`
                                            : 'Not provided'
                                    }
                                    selectable
                                />
                            }
                        />
                    </View>
                ) : (
                    <Text
                        style={[
                            residentDetailType.body,
                            { color: colors.text.muted },
                        ]}
                    >
                        This resident has not completed an academic profile.
                    </Text>
                )}
                <Text
                    style={[
                        residentDetailType.caption,
                        { color: colors.text.muted },
                    ]}
                >
                    Academic information is maintained by the resident.
                </Text>
            </ResidentSection>
            {academic ? (
                <ResidentSection title="Living preferences" icon="moon-outline">
                    <ProfileFactPair
                        first={
                            <RoomDetailFact
                                icon="moon-outline"
                                label="Sleep time"
                                value={academic.sleepTime || 'Not provided'}
                                selectable
                            />
                        }
                        second={
                            <RoomDetailFact
                                icon="sunny-outline"
                                label="Wake-up time"
                                value={academic.wakeUpTime || 'Not provided'}
                                selectable
                            />
                        }
                    />
                    <Text
                        style={[
                            residentDetailType.caption,
                            { color: colors.text.muted },
                        ]}
                    >
                        Roommate preference
                    </Text>
                    <View
                        style={{
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: colors.surface.subtle,
                        }}
                    >
                        <Text
                            selectable
                            style={[
                                residentDetailType.body,
                                { color: colors.text.primary },
                            ]}
                        >
                            {academic.roommatePreference || 'Not provided'}
                        </Text>
                    </View>
                    {academic.traits?.length ? (
                        <View style={{ gap: 6 }}>
                            <Text
                                style={[
                                    residentDetailType.caption,
                                    { color: colors.text.muted },
                                ]}
                            >
                                Profile traits
                            </Text>
                            <View className="flex-row flex-wrap gap-dormly-8">
                                {academic.traits.map((trait, index) => (
                                    <Text
                                        key={`${trait}-${index}`}
                                        style={[
                                            residentDetailType.caption,
                                            {
                                                flexShrink: 1,
                                                backgroundColor:
                                                    colors.status.info,
                                                color: colors.status.onInfo,
                                                borderRadius: 8,
                                                paddingHorizontal: 8,
                                                paddingVertical: 4,
                                            },
                                        ]}
                                    >
                                        {trait}
                                    </Text>
                                ))}
                            </View>
                        </View>
                    ) : null}
                </ResidentSection>
            ) : null}
            <ResidentSection
                title={`Personal documents (${profile.documents.length})`}
                icon="documents-outline"
            >
                {profile.documents.map((document) => (
                    <ResidentDocumentRow
                        key={document.id}
                        document={document}
                        onView={() => onViewDocument(document)}
                    />
                ))}
                {!profile.documents.length ? (
                    <Text
                        style={[
                            residentDetailType.body,
                            { color: colors.text.muted },
                        ]}
                    >
                        No personal documents uploaded.
                    </Text>
                ) : null}
                <Text
                    style={[
                        residentDetailType.caption,
                        { color: colors.text.muted },
                    ]}
                >
                    Document review actions are available in the Resident tab.
                </Text>
            </ResidentSection>
        </View>
    );
}
