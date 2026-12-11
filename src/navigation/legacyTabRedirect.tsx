import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

type StaticPathname = Exclude<
    Extract<Href, { pathname: string }>,
    { params: object }
>['pathname'];

export function legacyTabRedirect(pathname: StaticPathname) {
    return function LegacyTabRedirect() {
        const params = useLocalSearchParams();
        return <Redirect href={{ pathname, params }} />;
    };
}
