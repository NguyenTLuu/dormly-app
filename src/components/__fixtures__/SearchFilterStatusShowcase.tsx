import DomainStatusBadge from '@/components/data-display/DomainStatusBadge';
import SearchField from '@/components/forms/SearchField';
import { FilterChip, GroupTabs } from '@/components/forms/SelectionControls';
import SemanticBadge from '@/components/ui/SemanticBadge';
import RequestSearchBar from '@/features/requests/components/RequestSearchBar';
import ManagementSearchBar from '@/features/rooms/components/ManagementSearchBar';
import { KeyboardAwareScrollView } from '@/components/forms/KeyboardAwareScrollView';
import {
    DormlyLayout,
    DormlySpacing,
    DormlyTypography,
} from '@/theme/theme';
import { useState } from 'react';
import { Text, View } from 'react-native';

// Isolated development preview. No route, query, normalization or real records.
export default function SearchFilterStatusShowcase() {
    const [group, setGroup] = useState<'tickets' | 'transfers'>('tickets');
    const [queries, setQueries] = useState({ tickets: '', transfers: '' });
    const [filters, setFilters] = useState({
        tickets: 'OPEN',
        transfers: 'PENDING',
    });
    const [actions, setActions] = useState(0);
    return (
        <KeyboardAwareScrollView
            contentContainerStyle={{
                padding: DormlyLayout.screen,
                gap: DormlyLayout.section,
            }}
        >
            <Text style={DormlyTypography.section}>
                I06 preview — local controls only
            </Text>
            <GroupTabs
                accessibilityLabel="Request workspaces"
                options={[
                    { value: 'tickets', label: 'Tickets' },
                    { value: 'transfers', label: 'Transfers', count: null },
                ]}
                value={group}
                onChange={setGroup}
            />
            <RequestSearchBar
                variant="everyday"
                group={group}
                value={queries[group]}
                onChange={(value) =>
                    setQueries((current) => ({ ...current, [group]: value }))
                }
            />
            <View
                style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: DormlySpacing[8],
                }}
            >
                {(group === 'tickets'
                    ? ['OPEN', 'IN_PROGRESS', 'CLOSED']
                    : ['PENDING', 'APPROVED', 'REJECTED']
                ).map((value) => (
                    <FilterChip
                        key={value}
                        label={value}
                        selected={filters[group] === value}
                        onPress={() =>
                            setFilters((current) => ({
                                ...current,
                                [group]: value,
                            }))
                        }
                    />
                ))}
                <FilterChip
                    label="Unknown count — nhãn dài để kiểm tra xuống dòng"
                    count={null}
                    selected={false}
                    disabled
                />
                <FilterChip
                    label="Known zero"
                    count={0}
                    selected={false}
                    onPress={() => setActions((n) => n + 1)}
                />
            </View>
            <SearchField
                accessibilityLabel="Disabled example search"
                value="Nguyễn Thị Ánh"
                onChangeText={() => {}}
                disabled
                onClear={() => setActions((n) => n + 1)}
            />
            <ManagementSearchBar
                variant="everyday"
                value={queries.tickets}
                onChangeText={(value) =>
                    setQueries((current) => ({ ...current, tickets: value }))
                }
                activeFilterCount={2}
                onFilterPress={() => setActions((n) => n + 1)}
            />
            <Text style={DormlyTypography.supporting}>
                Local filter action calls: {actions}
            </Text>
            <View
                style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: DormlySpacing[8],
                }}
            >
                {(
                    ['neutral', 'info', 'success', 'warning', 'danger'] as const
                ).map((tone) => (
                    <SemanticBadge
                        key={tone}
                        tone={tone}
                        label={`${tone}: nhãn trạng thái dài có dấu tiếng Việt`}
                    />
                ))}
                <DomainStatusBadge domain="ticket" value="RESOLVED" />
                <DomainStatusBadge domain="ticket" value="CLOSED" />
                <DomainStatusBadge domain="ticketPriority" value="LOW" />
                <DomainStatusBadge domain="document" value="MISSING" />
                <DomainStatusBadge domain="invoice" value="OVERDUE" />
                <DomainStatusBadge domain="invoice" value="UNKNOWN" />
                <DomainStatusBadge domain="document" />
            </View>
        </KeyboardAwareScrollView>
    );
}
