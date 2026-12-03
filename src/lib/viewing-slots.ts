export interface ViewingTimeSlot {
  id: string;
  label: string;
  available: boolean;
}

export interface ViewingDateOption {
  isoDate: string;
  dayLabel: string;
  dateLabel: string;
  slots: ViewingTimeSlot[];
}

const STANDARD_SLOTS = [
  "10:00 AM",
  "12:30 PM",
  "3:00 PM",
  "5:30 PM",
];

/**
 * Generates upcoming 7-day viewing appointment dates and available slots,
 * marking already-reserved slots for that property/date as unavailable.
 */
export function getAvailableViewingSchedule(
  propertyId: string,
  bookedSlots: Array<{ date: string; timeSlot: string }> = [],
  baseDate: Date = new Date()
): ViewingDateOption[] {
  const bookedSet = new Set(
    bookedSlots.map((b) => `${b.date}__${b.timeSlot}`)
  );

  // Deterministic seed from property ID for realistic slot availability
  const propHash = propertyId
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const schedule: ViewingDateOption[] = [];

  for (let offset = 1; offset <= 7; offset++) {
    const d = new Date(baseDate.getTime());
    d.setDate(d.getDate() + offset);
    const isoDate = d.toISOString().slice(0, 10);

    const dayLabel = d.toLocaleDateString("en-US", { weekday: "short" });
    const dateLabel = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });

    const slots: ViewingTimeSlot[] = STANDARD_SLOTS.map((label, idx) => {
      const isBooked = bookedSet.has(`${isoDate}__${label}`);
      // Deterministic single busy slot on alternating days
      const isExistingHold = (propHash + offset + idx) % 7 === 0;
      return {
        id: `${isoDate}_${label}`,
        label,
        available: !isBooked && !isExistingHold,
      };
    });

    schedule.push({
      isoDate,
      dayLabel,
      dateLabel,
      slots,
    });
  }

  return schedule;
}

export function generateViewingConfirmationCode(): string {
  const suffix = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `VL-${suffix}`;
}
