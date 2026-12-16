import { calendarModel, calendarRange, dayAt } from './calendar.js';
function calendarUrl(month, day = '') {
    const query = new URLSearchParams({ month });
    if (day)
        query.set('day', day);
    return '/?' + query + (day ? '#practice-detail' : '#practice');
}
export async function showStaticPractice(section) {
    const params = new URLSearchParams(location.search);
    const timeZone = section.dataset.timeZone;
    const today = dayAt(new Date(), timeZone);
    const range = calendarRange(params.get('month') ?? '', today);
    const day = params.get('day') ?? '';
    if (!day && range.month === section.dataset.staticCalendar)
        return;
    const response = await fetch('/assets/practice-index.json');
    if (!response.ok)
        throw new Error('Practice index unavailable');
    const records = await response.json();
    const practice = calendarModel(range, day, records.filter((record) => record.day >= range.start && record.day <= range.last));
    section.querySelector('.month-switch span').textContent = practice.label;
    section.querySelector('.heat-total strong').textContent = String(practice.total);
    section.querySelector('.heatmap-grid').setAttribute('aria-label', practice.label + '写题热力图');
    for (const [label, month] of [['上个月', practice.previous], ['下个月', practice.next]]) {
        const link = section.querySelector('.month-switch [aria-label="' + label + '"]');
        link.href = calendarUrl(month);
        link.hidden = !month;
    }
    const cells = practice.cells.map((cell) => {
        if (cell.future) {
            const spacer = document.createElement('span');
            spacer.className = 'heat-cell future';
            spacer.setAttribute('aria-hidden', 'true');
            return spacer;
        }
        const link = document.createElement('a');
        const selected = practice.selected?.day === cell.day;
        link.className = 'heat-cell level-' + cell.level + (cell.active ? '' : ' outside') + (selected ? ' selected' : '');
        link.dataset.day = cell.day;
        link.title = cell.day + ' 解题 ' + cell.count + ' 题';
        link.setAttribute('aria-label', link.title);
        link.href = calendarUrl(cell.day.slice(0, 7), cell.day);
        if (selected)
            link.setAttribute('aria-current', 'date');
        return link;
    });
    section.querySelector('.heat-cells').replaceChildren(...cells);
    if (practice.selected) {
        const template = section.querySelector('[data-practice-detail]');
        const detail = template.content.firstElementChild.cloneNode(true);
        const record = practice.selected;
        const time = detail.querySelector('time');
        time.dateTime = record.day;
        time.textContent = record.day;
        detail.querySelector('a').href = calendarUrl(practice.month);
        const summary = document.createElement('p');
        summary.textContent = (record.count ? '解决 ' + record.count + ' 题' : '当天没有解题记录') + (record.platform ? ' · ' + record.platform : '');
        detail.append(summary);
        const problems = record.problems.split(/\r?\n/).filter((line) => line.trim());
        if (problems.length) {
            const list = document.createElement('ul');
            for (const problem of problems) {
                const item = document.createElement('li');
                item.textContent = problem;
                list.append(item);
            }
            detail.append(list);
        }
        if (record.notes) {
            const notes = document.createElement('p');
            notes.className = 'line-breaks';
            notes.textContent = record.notes;
            detail.append(notes);
        }
        section.append(detail);
        if (location.hash === '#practice-detail')
            detail.scrollIntoView();
    }
}
//# sourceMappingURL=static-practice.js.map