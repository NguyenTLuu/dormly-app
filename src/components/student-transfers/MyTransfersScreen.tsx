import { ButtonLabel, LabeledButton } from '@/components/ActionButton';
import OperationalSearchField from '@/components/OperationalSearchField';
import { transferExecutionLabel } from '@/utils/transfer-review';
import { getMyTransfers } from '@/api/transferApi';
import { useAuth } from '@/auth/AuthContext';
import FeatureInfo from '@/components/FeatureInfo';
import ServicePage, {
    ServiceFilters,
    ServiceState,
} from '@/components/student-services/ServicePage';
import { useStudentServiceQuery } from '@/hooks/useStudentServiceQuery';
import { serviceLabel, serviceTime } from '@/utils/student-services';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';

export function TransferBadge({ status }: { status: string }) {
    return (
        <Text
            className={`self-start rounded-full px-3 py-1 text-xs font-bold ${status === 'APPROVED' ? 'bg-green-100 text-green-800' : status === 'REJECTED' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}
        >
            {serviceLabel(status)}
        </Text>
    );
}

export default function MyTransfersScreen() {
    const { session } = useAuth();
    const router = useRouter();
    const query = useStudentServiceQuery(['transfers'], () =>
        getMyTransfers(session!.userId)
    );
    const [status, setStatus] = useState('ALL');
    const [search, setSearch] = useState('');
    const entries = (query.data ?? []).filter(
        (item) =>
            (status === 'ALL' || status === item.status) &&
            `${item.reason} ${item.reviewNote ?? ''}`
                .toLowerCase()
                .includes(search.trim().toLowerCase())
    );
    return (
        <ServicePage
            title="My transfers"
            subtitle="Your room-change requests and review results"
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
        >
            <FeatureInfo>
                Submit a reason for management to review. Open a request to read
                its status and review note. A destination room is chosen by
                management.
            </FeatureInfo>
            <LabeledButton
                size="compact"
                accessibilityRole="button"
                onPress={() => router.push('/student-request-details/transfer')}
                className="bg-blue-600 items-center"
            >
                <ButtonLabel className="text-white">
                    New transfer request
                </ButtonLabel>
            </LabeledButton>
            <OperationalSearchField
                accessibilityLabel="Search your transfer requests"
                value={search}
                onChangeText={setSearch}
                placeholder="Search reason or review note"
                placeholderTextColor="#64748B"

            />
            <ServiceFilters
                selected={status}
                onChange={setStatus}
                values={['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map(
                    (value) => ({
                        value,
                        label: value === 'ALL' ? 'All' : serviceLabel(value),
                    })
                )}
            />
            {query.isLoading ? (
                <ServiceState loading title="Loading transfer requests..." />
            ) : null}
            {query.isError ? (
                <ServiceState
                    title="Could not refresh transfers"
                    retry={() => void query.refetch()}
                />
            ) : null}
            {entries.map((item) => (
                <TouchableOpacity
                    key={item.id}
                    accessibilityRole="button"
                    onPress={() =>
                        router.push({
                            pathname: '/student-request-details/transfers/[id]',
                            params: { id: item.id },
                        })
                    }
                    className="bg-white rounded-2xl border border-slate-200 p-4 gap-3 shadow-dormly-card"
                >
                    <TransferBadge status={item.status} />
                    {item.status === 'APPROVED' ? (
                        <Text className="text-slate-600 text-sm">
                            {transferExecutionLabel(item)}
                        </Text>
                    ) : null}
                    <Text
                        className="text-slate-800 text-base font-bold"
                        numberOfLines={3}
                    >
                        {item.reason}
                    </Text>
                    <Text className="text-slate-500 text-xs">
                        Submitted: {serviceTime(item.createdAt)}
                    </Text>
                    {item.reviewNote ? (
                        <Text className="text-slate-600" numberOfLines={2}>
                            {item.reviewNote}
                        </Text>
                    ) : null}
                    <Text className="text-blue-700 font-bold text-sm">
                        View request
                    </Text>
                </TouchableOpacity>
            ))}
            {!query.isLoading && !query.isError && !entries.length ? (
                <ServiceState
                    title={
                        search || status !== 'ALL'
                            ? 'No matching requests'
                            : 'No transfer requests yet'
                    }
                    message="Your submitted room-change requests will appear here."
                />
            ) : null}
        </ServicePage>
    );
}
