import { postsPerPage, staticListingPath } from './public-site.js';
export async function showStaticSearch(header) {
    const form = header.querySelector('.search-form');
    const base = form.getAttribute('action');
    const params = new URLSearchParams(location.search);
    const q = (params.get('q') ?? '').trim().slice(0, 120);
    const tag = header.dataset.tag || (header.dataset.category ? params.get('tag') ?? '' : '');
    const category = header.dataset.category;
    const results = document.querySelector('[data-post-results]');
    const count = header.querySelector('[data-post-count]');
    const selectedPage = /^\d+$/.test(params.get('page') || '') ? Number(params.get('page')) : 1;
    const queryTag = category ? tag : '';
    if (!q && !params.has('tag') && !params.has('page')) {
        results.querySelector('.page-jump')?.addEventListener('submit', (event) => {
            event.preventDefault();
            const page = Number(new FormData(event.currentTarget).get('page'));
            location.assign(staticListingPath(base, page));
        });
        return;
    }
    if (q) {
        const input = form.querySelector('[data-search]');
        input.value = q;
        input.dispatchEvent(new Event('input'));
        const title = header.querySelector('h1');
        title.textContent = '搜索结果';
        document.title = document.title.replace(/^[^·]+/, '搜索结果 ');
        const robots = document.createElement('meta');
        robots.name = 'robots';
        robots.content = 'noindex, follow';
        document.head.append(robots);
    }
    document.querySelectorAll('.chips a, main .tag-list a').forEach((link) => {
        const url = new URL(link.href);
        if (q)
            url.searchParams.set('q', q);
        link.href = url.href;
        if (queryTag && link.dataset.tagSlug === queryTag)
            link.setAttribute('aria-current', 'page');
    });
    if (queryTag) {
        const field = document.createElement('input');
        field.type = 'hidden';
        field.name = 'tag';
        field.value = queryTag;
        form.append(field);
        const clear = document.createElement('a');
        const clearUrl = new URL(base, location.origin);
        if (q)
            clearUrl.searchParams.set('q', q);
        clear.href = clearUrl.href;
        clear.textContent = '全部标签';
        document.querySelector('main .tag-list')?.prepend(clear);
    }
    count.textContent = '正在查找文章…';
    results.replaceChildren();
    results.setAttribute('aria-busy', 'true');
    try {
        const response = await fetch('/assets/search-index.json');
        if (!response.ok)
            throw new Error('Search index unavailable');
        const posts = await response.json();
        const words = q.normalize('NFC').toLowerCase().match(/\S+/g) ?? [];
        const matches = posts.filter((post) => (!category || post.category === category)
            && (!tag || post.tags.includes(tag))
            && words.every((word) => post.title.includes(word) || post.body.includes(word)));
        count.textContent = q ? '“' + q + '”找到 ' + matches.length + ' 篇文章' : '共 ' + matches.length + ' 篇文章';
        if (!matches.length) {
            const message = document.createElement('p');
            message.className = 'empty';
            message.textContent = q ? '没有匹配的文章。试试其他关键词。' : '这里还没有发布的文章。';
            results.append(message);
            return;
        }
        const pages = Math.ceil(matches.length / postsPerPage);
        const page = Math.min(Math.max(1, selectedPage), pages);
        const list = document.createElement('div');
        list.className = 'post-list';
        // Cards come from the normal EJS view, which escapes all post metadata.
        list.innerHTML = matches.slice((page - 1) * postsPerPage, page * postsPerPage).map(({ card }) => card).join('');
        results.append(list);
        if (pages > 1)
            results.append(pagination(base, q, queryTag, page, pages));
    }
    catch {
        count.textContent = '搜索数据暂时无法加载，请刷新重试。';
    }
    finally {
        results.removeAttribute('aria-busy');
    }
}
function pagination(base, q, tag, page, pages) {
    const navigation = document.createElement('nav');
    navigation.className = 'pagination';
    navigation.setAttribute('aria-label', '分页');
    const addLink = (index, text, label) => {
        const link = document.createElement('a');
        const url = new URL(base, location.origin);
        if (q)
            url.searchParams.set('q', q);
        if (tag)
            url.searchParams.set('tag', tag);
        if (index > 1)
            url.searchParams.set('page', String(index));
        link.href = url.href;
        link.textContent = text;
        link.setAttribute('aria-label', label);
        if (index === page)
            link.setAttribute('aria-current', 'page');
        navigation.append(link);
    };
    if (page > 1)
        addLink(page - 1, '上一页', '上一页');
    const indexes = [...new Set([1, ...Array.from({ length: 5 }, (_, index) => page + index - 2).filter((index) => index > 1 && index < pages), pages])];
    for (const [position, index] of indexes.entries()) {
        if (position > 0 && index - indexes[position - 1] > 1) {
            const separator = document.createElement('span');
            separator.textContent = '…';
            separator.setAttribute('aria-hidden', 'true');
            navigation.append(separator);
        }
        addLink(index, String(index), '第 ' + index + ' 页');
    }
    if (page < pages)
        addLink(page + 1, '下一页', '下一页');
    return navigation;
}
//# sourceMappingURL=static-search.js.map