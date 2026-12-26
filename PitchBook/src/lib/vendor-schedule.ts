import type { BookingProfile } from '@/types/booking';
import type { Slot } from '@/lib/api/vendors';

/** Booking and slot clocks are Pakistan local time, while Date.now() is UTC. */
export function pakistanSlotEnd(date: string, endTime: string, endDate?: string | null): number {
  return new Date(`${endDate || date}T${endTime.slice(0, 5)}:00+05:00`).getTime();
}

export function bookingEnd(booking: BookingProfile): number {
  const endDate = booking.end_date || (booking.end_time < booking.start_time
    ? new Date(new Date(`${booking.date}T12:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10)
    : booking.date);
  return pakistanSlotEnd(booking.date, booking.end_time, endDate);
}

export function slotIsCurrentOrFuture(slot: Slot, now = Date.now()): boolean {
  const endDate = slot.end_date || (slot.end_time < slot.start_time
    ? new Date(new Date(`${slot.date}T12:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10)
    : slot.date);
  return pakistanSlotEnd(slot.date, slot.end_time, endDate) > now;
}

export function splitVendorSchedule(bookings: BookingProfile[], now = Date.now()) {
  const active = bookings.filter((booking) => booking.status === 'confirmed' && bookingEnd(booking) > now)
    .sort((a, b) => new Date(`${a.date}T${a.start_time.slice(0, 5)}:00+05:00`).getTime() - new Date(`${b.date}T${b.start_time.slice(0, 5)}:00+05:00`).getTime());
  const ended = bookings.filter((booking) => booking.status === 'confirmed' && bookingEnd(booking) <= now)
    .sort((a, b) => bookingEnd(b) - bookingEnd(a));
  return { active, ended };
}
