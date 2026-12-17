import { queryOptions } from '@tanstack/react-query';
import { getServices } from './salon.functions';
export const servicesQuery = queryOptions({ queryKey: ['services'], queryFn: () => getServices(), staleTime: 60000 });
export function pageMeta(title: string, description: string) { return { meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }; }
