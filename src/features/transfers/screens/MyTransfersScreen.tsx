import { transferKeys } from '@/features/transfers/transfers.keys';
import { LabeledButton } from '@/components/ui/ActionButton';
import OperationalSearchField from '@/components/OperationalSearchField';
import { transferExecutionLabel } from '@/features/transfers/transfer-review.utils';
import { getMyTransfers } from '@/features/transfers/transfer.api';
import { useAuth } from '@/providers/AuthProvider';
import FeatureInfo from '@/components/feedback/FeatureInfo';
import ServicePage, {
    ServiceFilters,
    ServiceState,
} from '@/features/account/components/ServicePage';
import { useStudentServiceQuery } from '@/features/account/hooks/useStudentServiceQuery';
import { serviceLabel, serviceTime } from '@/features/account/student-services.utils';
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
    const query = useStudentServiceQuery(transferKeys.studentList, () =>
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
                colorStyle="primary"
                colorFamily="blue"
                size="compact"
                accessibilityRole="button"
                onPress={() => router.push('/student/requests/transfer')}
                className="items-center"
            >
                {({ label: renderLabel }) => (
                    <>{renderLabel({ children: <>New transfer request</> })}</>
                )}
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
                            pathname: '/student/requests/transfers/[id]',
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
