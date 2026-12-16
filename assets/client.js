const publishForm = document.querySelector('[data-publish-state]');
if (publishForm?.dataset.publishState === 'running') {
    const button = publishForm.querySelector('button');
    const status = publishForm.querySelector('[role="status"]');
    const link = publishForm.querySelector('a');
    const checkStatus = async () => {
        try {
            const response = await fetch(publishForm.action, { cache: 'no-store', redirect: 'manual' });
            if (response.type === 'opaqueredirect') {
                location.assign('/admin/login');
                return;
            }
            if (!response.ok)
                throw new Error('状态暂时不可用');
            const { state, message } = await response.json();
            publishForm.dataset.publishState = state;
            status.textContent = message;
            if (state !== 'running') {
                button.disabled = false;
                button.textContent = '发布到网站';
                link.hidden = state !== 'pushed' && state !== 'unchanged';
                return;
            }
        }
        catch {
            status.textContent = '暂时无法读取发布状态，正在重试…';
        }
        window.setTimeout(checkStatus, 1200);
    };
    void checkStatus();
}
const search = document.querySelector('[data-search]');
if (search) {
    const clear = document.querySelector('[data-clear-search]');
    const sync = () => { if (clear)
        clear.hidden = search.value === ''; };
    sync();
    search.addEventListener('input', sync);
    clear?.addEventListener('click', () => {
        search.value = '';
        sync();
        search.focus();
        const url = new URL(window.location.href);
        if (url.searchParams.has('q')) {
            url.searchParams.delete('q');
            url.searchParams.delete('page');
            if (document.querySelector('[data-static-list]'))
                url.pathname = new URL(search.form.action).pathname;
            window.location.assign(url);
        }
    });
    document.addEventListener('keydown', (event) => {
        const target = event.target;
        if (event.key !== '/' || event.isComposing || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey
            || (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')))
            return;
        event.preventDefault();
        search.focus();
        search.select();
    });
}
document.querySelectorAll('[data-copy]').forEach((button) => {
    let reset;
    button.addEventListener('click', async () => {
        const code = button.closest('.code-block')?.querySelector('code')?.textContent;
        if (code == null)
            return;
        let copied = false;
        try {
            await navigator.clipboard.writeText(code);
            copied = true;
        }
        catch {
            const field = document.createElement('textarea');
            field.className = 'clipboard-fallback';
            field.value = code;
            document.body.append(field);
            field.select();
            try {
                copied = document.execCommand('copy');
            }
            catch {
                copied = false;
            }
            field.remove();
            button.focus();
        }
        button.textContent = copied ? '已复制' : '复制失败';
        button.setAttribute('aria-label', button.textContent);
        window.clearTimeout(reset);
        reset = window.setTimeout(() => {
            button.textContent = '复制';
            button.setAttribute('aria-label', '复制代码');
        }, 1800);
    });
});
document.querySelectorAll('[data-delete]').forEach((form) => {
    form.addEventListener('submit', (event) => {
        if (!window.confirm(form.dataset.delete || '确定删除这条记录？'))
            event.preventDefault();
    });
});
document.querySelectorAll('[data-fallback-image]').forEach((image) => {
    function hideBrokenImage() { image.hidden = true; }
    if (image.complete && image.naturalWidth === 0)
        hideBrokenImage();
    image.addEventListener('error', hideBrokenImage, { once: true });
});
document.querySelectorAll('.prose').forEach((prose) => {
    const formulas = Array.from(prose.querySelectorAll('.katex:not(.katex-display > .katex)'))
        .filter((formula) => !formula.closest('.table-scroll'));
    if (!formulas.length)
        return;
    function fitInlineFormulas() {
        const container = prose.clientWidth;
        for (const formula of formulas) {
            const bases = formula.querySelectorAll('.katex-html > .katex-base');
            const width = Array.from(bases).reduce((sum, base) => sum + base.getBoundingClientRect().width, 0);
            const scroll = width > container;
            formula.classList.toggle('katex-scroll', scroll);
            if (scroll)
                formula.tabIndex = 0;
            else
                formula.removeAttribute('tabindex');
        }
    }
    const observer = new ResizeObserver(fitInlineFormulas);
    observer.observe(prose);
    void document.fonts.ready.then(fitInlineFormulas);
});
const staticList = document.querySelector('[data-static-list]');
if (staticList)
    void import('./static-search.js').then(({ showStaticSearch }) => showStaticSearch(staticList));
const staticCalendar = document.querySelector('[data-static-calendar]');
if (staticCalendar) {
    try {
        const { showStaticPractice } = await import('./static-practice.js');
        await showStaticPractice(staticCalendar);
    }
    catch {
        const message = document.createElement('p');
        message.textContent = '写题记录暂时无法加载，请刷新重试。';
        staticCalendar.append(message);
    }
}
const heatmap = document.querySelector('.heat-cells');
if (heatmap) {
    const cells = Array.from(heatmap.children);
    const days = cells.filter((cell) => cell instanceof HTMLAnchorElement);
    const entry = days.find((day) => day.hasAttribute('aria-current'))
        ?? days.find((day) => !day.classList.contains('outside'));
    function setEntry(current) {
        for (const day of days)
            day.tabIndex = day === current ? 0 : -1;
    }
    setEntry(entry);
    heatmap.addEventListener('focusin', (event) => {
        if (event.target instanceof HTMLAnchorElement)
            setEntry(event.target);
    });
    heatmap.addEventListener('keydown', (event) => {
        if (!(event instanceof KeyboardEvent) || !(event.target instanceof HTMLAnchorElement))
            return;
        const offsets = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
        const offset = offsets[event.key];
        if (!offset)
            return;
        event.preventDefault();
        const start = cells.indexOf(event.target);
        const next = cells[start + offset];
        if (next instanceof HTMLAnchorElement)
            next.focus();
    });
}
export {};
//# sourceMappingURL=client.js.map