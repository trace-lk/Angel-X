const toGoogleDate = (date) => date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
export const buildGoogleCalendarUrl = (event) => {
    const base = event.event_date ? new Date(event.event_date) : new Date();
    const applyTime = (time) => {
        const d = new Date(base);
        if (time) {
            const [h, m] = time.split(":").map(Number);
            if (!Number.isNaN(h))
                d.setHours(h, m || 0, 0, 0);
        }
        return d;
    };
    const start = applyTime(event.start_time);
    const end = event.end_time ? applyTime(event.end_time) : new Date(start.getTime() + 60 * 60 * 1000);
    const params = new URLSearchParams({
        action: "TEMPLATE",
        text: event.event_name,
        dates: `${toGoogleDate(start)}/${toGoogleDate(end)}`,
        details: event.description || "",
        location: event.venue || event.meeting_link || "",
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
};
