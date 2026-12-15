import { ManagementChoice } from '@/components/forms/ManagementFormControls';
import { AudienceOptions } from '@/features/notifications/components/NotificationAudienceViews';
import { incidentControlText } from './IncidentControls';
import FieldHeading from './IncidentFieldHeading';

import IncidentAudienceMultiChoice, { type IncidentOption } from './IncidentAudienceMultiChoice';

const audienceRows = (options: IncidentOption[]): [string, { label: string }][] =>
    options.map(({ value, label }) => [value, { label }]);

export default function IncidentPublishAudience({
    contacts,
    contactId,
    onContactChange,
    areas,
    areaNodeIds,
    onAreasChange,
    disabled,
    showContact = true,
    showAreas = true,
}: {
    contacts: IncidentOption[];
    contactId: string;
    onContactChange: (id: string) => void;
    areas: IncidentOption[];
    areaNodeIds: string[];
    onAreasChange: (ids: string[]) => void;
    disabled: boolean;
    showContact?: boolean;
    showAreas?: boolean;
}) {
    return (
        <>
            {showContact ? <ManagementChoice
                focusAppearance="border"
                variant="everyday"
                label="Contact"
                renderLabel={() => (
                    <FieldHeading title="Contact" icon="account-outline" hint="Choose who will coordinate the response." />
                )}
                textStyle={incidentControlText}
                value={contactId}
                onChange={onContactChange}
                options={contacts}
                disabled={disabled}
                renderOptions={(options, onSelect) => (
                    <AudienceOptions
                        options={audienceRows(options)}
                        kind="contact"
                        selectedId={contactId}
                        selectionRole="radio"
                        disabled={disabled}
                        onSelect={onSelect}
                    />
                )}
            /> : null}
            {showAreas ? (
                <IncidentAudienceMultiChoice
                    label="Add affected area"
                    hint="Choose the areas affected by this incident."
                    icon="map-marker-outline"
                    kind="building"
                    selectedLabel="Selected areas"
                    options={areas}
                    values={areaNodeIds}
                    onChange={onAreasChange}
                    disabled={disabled}
                />
            ) : null}
        </>
    );
}
