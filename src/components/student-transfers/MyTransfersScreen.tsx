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
import { Text, TextInput, TouchableOpacity } from 'react-native';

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
            <TouchableOpacity
                accessibilityRole="button"
                onPress={() => router.push('/student-request-details/transfer')}
                className="bg-blue-600 rounded-xl py-3 items-center"
            >
                <Text className="text-white font-bold">
                    New transfer request
                </Text>
            </TouchableOpacity>
            <TextInput
                accessibilityLabel="Search your transfer requests"
                value={search}
                onChangeText={setSearch}
                placeholder="Search reason or review note"
                placeholderTextColor="#64748B"
                className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-800"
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
                    className="bg-white rounded-2xl border border-slate-200 p-4 gap-3"
                >
                    <TransferBadge status={item.status} />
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
