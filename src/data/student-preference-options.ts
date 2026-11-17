export const preferenceDefinitions = [
    {
        key: 'quietPreference',
        title: 'Noise tolerance',
        low: 'Need quiet',
        high: 'Comfortable with noise',
    },
    {
        key: 'socialPreference',
        title: 'Social interaction',
        low: 'Prefer privacy',
        high: 'Enjoy socializing',
    },
    {
        key: 'studyHabit',
        title: 'Study style',
        low: 'Quiet solo study',
        high: 'Active group study',
    },
    {
        key: 'routineStrictness',
        title: 'Daily routine',
        low: 'Flexible',
        high: 'Very structured',
    },
    {
        key: 'adaptability',
        title: 'Adjusting to change',
        low: 'Need time to adjust',
        high: 'Adapt easily',
    },
] as const;
