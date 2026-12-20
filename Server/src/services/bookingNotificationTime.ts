type BookedTime = { date: string; endDate?: string | null; startTime: string; endTime: string };

function clockTime(value: string): string {
  const [hours = 0, minutes = 0] = value.split(':').map(Number);
  const hour = hours % 12 || 12;
  return `${hour}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

export function bookingNotificationTime(booking: BookedTime): string {
  const [year = 1970, month = 1, day = 1] = booking.date.split('-').map(Number);
  const date = new Intl.DateTimeFormat('en-PK', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, month - 1, day)));
  const nextDay = booking.endDate && booking.endDate !== booking.date ? ' next day' : '';
  return `${date}, ${clockTime(booking.startTime)}–${clockTime(booking.endTime)}${nextDay}`;
}
