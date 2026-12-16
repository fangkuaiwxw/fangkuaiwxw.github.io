export const publicPages = ['/', '/archive', '/games', '/about', '/links'];
export const postsPerPage = 10;
export const staticPath = (path) => path.replace(/\/?$/, '/');
export const staticListingPath = (base, page) => staticPath(base) + (page > 1 ? 'page/' + page + '/' : '');
//# sourceMappingURL=public-site.js.map