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
const chuniImport = document.querySelector('[data-chuni-import]');
if (chuniImport) {
    const picker = chuniImport.querySelector('input[type="file"]');
    const submit = chuniImport.querySelector('button');
    const status = chuniImport.querySelector('[role="status"]');
    const token = chuniImport.querySelector('input[name="_csrf"]').value;
    submit.disabled = false;
    chuniImport.addEventListener('submit', async (event) => {
        event.preventDefault();
        const file = picker.files?.[0];
        if (!file || submit.disabled)
            return;
        status.hidden = false;
        if (file.size > 16 * 1024 * 1024) {
            status.className = 'form-error';
            status.textContent = '文件超过 16 MB。';
            return;
        }
        submit.disabled = true;
        status.className = 'field-help';
        status.textContent = '正在导入并计算 B30…';
        try {
            const response = await fetch(chuniImport.action, {
                method: 'POST', body: file,
                headers: { 'Content-Type': 'application/octet-stream', 'X-CSRF-Token': token },
            });
            if (response.status === 403)
                throw new Error('登录或校验已过期，请刷新页面后重试。');
            if (response.status === 413)
                throw new Error('文件超过 16 MB。');
            const { message } = await response.json();
            if (!response.ok)
                throw new Error(message);
            status.className = 'form-success';
            status.textContent = message;
            document.querySelector('[data-chuni-previous]')?.remove();
            chuniImport.reset();
        }
        catch (error) {
            status.className = 'form-error';
            status.textContent = error instanceof Error && !(error instanceof TypeError || error instanceof SyntaxError)
                ? error.message : '导入请求失败，请检查本地后台是否在运行。';
        }
        finally {
            submit.disabled = false;
        }
    });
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
const coverToggle = document.querySelector('[data-chuni-cover-toggle]');
if (coverToggle) {
    const storageKey = 'fangkuaiw.chunithm.showCovers';
    const ranking = document.querySelector('#chuni-scores');
    const covers = ranking.querySelectorAll('[data-cover-src]');
    let showCovers = true;
    try {
        showCovers = localStorage.getItem(storageKey) !== 'false';
    }
    catch { /* Storage may be unavailable. */ }
    function displayCovers() {
        ranking.classList.toggle('without-covers', !showCovers);
        for (const cover of covers) {
            if (!showCovers) {
                cover.querySelector('img')?.remove();
                continue;
            }
            const image = document.createElement('img');
            image.alt = '';
            image.width = 32;
            image.height = 32;
            image.loading = 'lazy';
            image.decoding = 'async';
            image.referrerPolicy = 'no-referrer';
            const source = cover.dataset.coverSrc;
            const remote = cover.dataset.coverFallback ?? source;
            const jacket = remote.match(/^https:\/\/image\.chunisupport\.net(\/jackets\/chunithm\/[a-f0-9]{16}\.webp)$/)?.[1];
            const sources = [...new Set([source.startsWith('/') ? source : '', jacket ? 'https://reiwa.f5.si' + jacket : '', remote].filter(Boolean))];
            let attempt = 0;
            image.addEventListener('error', () => {
                const next = sources[++attempt];
                if (next)
                    image.src = next;
                else
                    image.remove();
            });
            image.src = sources[attempt];
            cover.append(image);
        }
    }
    coverToggle.checked = showCovers;
    coverToggle.closest('label').hidden = false;
    displayCovers();
    coverToggle.addEventListener('change', () => {
        showCovers = coverToggle.checked;
        try {
            localStorage.setItem(storageKey, String(showCovers));
        }
        catch { /* The switch still works on this page. */ }
        displayCovers();
    });
}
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
