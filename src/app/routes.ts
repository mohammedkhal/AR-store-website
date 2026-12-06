import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
  index('routes/language-redirect.tsx'),
  route(':lang', 'routes/locale-layout.tsx', [
    index('routes/home.tsx'),
    route('offer/:id', 'routes/offer.tsx'),
    route('search', 'routes/search.tsx'),
    route('list', 'routes/list.tsx'),
    route('how-it-works', 'routes/how-it-works.tsx'),
    route('showrooms', 'routes/showrooms.tsx'),
    route('complaint', 'routes/complaint.tsx'),
    route('privacy', 'routes/privacy.tsx'),
  ]),
  route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;
