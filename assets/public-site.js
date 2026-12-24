import { gameSections } from './games.js';
export const publicPages = ['/', '/archive', '/games', ...gameSections.map(({ slug }) => '/games/' + slug), '/about', '/links'];
export const postsPerPage = 10;
export const staticPath = (path) => path.replace(/\/?$/, '/');
export const staticListingPath = (base, page) => staticPath(base) + (page > 1 ? 'page/' + page + '/' : '');
//# sourceMappingURL=public-site.js.map