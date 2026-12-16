const dayMs = 86400000;
const dateKey = (date) => date.toISOString().slice(0, 10);
export function validDay(value) {
    if (!/^[1-9]\d{3}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value))
        return false;
    const date = new Date(value + 'T00:00:00Z');
    return Number.isFinite(+date) && dateKey(date) === value;
}
export function dayAt(date, timeZone) {
    return new Intl.DateTimeFormat('sv-SE', {
        timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(date);
}
export function calendarRange(requested, today) {
    const month = validDay(requested + '-01') && requested >= '1900-01' && requested <= '9999-12' ? requested : today.slice(0, 7);
    const first = new Date(month + '-01T00:00:00Z');
    const after = new Date(first);
    after.setUTCMonth(first.getUTCMonth() + 1);
    const last = new Date(+after - dayMs);
    const finalSunday = +last + ((7 - last.getUTCDay()) % 7) * dayMs;
    const start = finalSunday - 90 * dayMs;
    const previous = new Date(first);
    previous.setUTCMonth(first.getUTCMonth() - 1);
    return {
        month, start: dateKey(new Date(start)), last: dateKey(last),
        dates: Array.from({ length: 91 }, (_, index) => dateKey(new Date(start + index * dayMs))),
        previous: month === '1900-01' ? '' : dateKey(previous).slice(0, 7),
        next: month === '9999-12' ? '' : dateKey(after).slice(0, 7),
        label: first.getUTCFullYear() + ' 年 ' + (first.getUTCMonth() + 1) + ' 月',
    };
}
export function calendarModel(range, selectedDay, records) {
    const { month, last, dates } = range;
    const counts = new Map(records.map((record) => [record.day, record]));
    const cells = dates.map((day) => {
        const count = counts.get(day)?.count ?? 0;
        const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 4 ? 2 : count <= 7 ? 3 : 4;
        return { day, count, level, active: day.startsWith(month), future: !validDay(day) || day > last };
    });
    const total = records.filter(({ day }) => day.startsWith(month)).reduce((sum, record) => sum + record.count, 0);
    const selected = validDay(selectedDay) && selectedDay.startsWith(month)
        ? counts.get(selectedDay) ?? { day: selectedDay, count: 0, problems: '', platform: '', notes: '' }
        : undefined;
    return { ...range, cells, selected, total };
}
//# sourceMappingURL=calendar.js.map