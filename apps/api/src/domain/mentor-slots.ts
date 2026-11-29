import type { MentorAvailabilitySlot, MentorSlot } from "@open-lms/types";

export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export interface SlotOptions {
  days?: number;
  minLeadHours?: number;
  minutes?: number;
}

/**
 * Converts a mentor's weekly WIB availability template into concrete UTC ISO slots
 * for the next `days` days, excluding slots within `minLeadHours` of `now` and already booked timestamps.
 */
export function upcomingSlots(
  template: MentorAvailabilitySlot[],
  bookedStartsAtIso: Iterable<string>,
  now: Date = new Date(),
  opts: SlotOptions = {},
): MentorSlot[] {
  const days = opts.days ?? 14;
  const minLeadHours = opts.minLeadHours ?? 12;
  const durationMinutes = opts.minutes ?? 60;
  if (!template.length || durationMinutes <= 0 || days <= 0) return [];

  const bookedEpoch = new Set<number>();
  for (const iso of bookedStartsAtIso) {
    const t = Date.parse(iso);
    if (!Number.isNaN(t)) bookedEpoch.add(t);
  }

  const earliestMs = now.getTime() + minLeadHours * 60 * 60 * 1000;
  const nowWib = new Date(now.getTime() + WIB_OFFSET_MS);
  const baseWibMidnightUtcMs = Date.UTC(nowWib.getUTCFullYear(), nowWib.getUTCMonth(), nowWib.getUTCDate()) - WIB_OFFSET_MS;

  const sortedTemplate = [...template].sort((a, b) => a.weekday - b.weekday || a.startMinute - b.startMinute);
  const results: MentorSlot[] = [];

  for (let d = 0; d < days; d++) {
    const dayStartUtcMs = baseWibMidnightUtcMs + d * 24 * 60 * 60 * 1000;
    const wibDate = new Date(dayStartUtcMs + WIB_OFFSET_MS);
    const weekday = wibDate.getUTCDay();

    for (const row of sortedTemplate) {
      if (row.weekday !== weekday) continue;
      for (let startMin = row.startMinute; startMin + durationMinutes <= row.endMinute; startMin += durationMinutes) {
        const slotStartMs = dayStartUtcMs + startMin * 60 * 1000;
        if (slotStartMs < earliestMs) continue;
        if (bookedEpoch.has(slotStartMs)) continue;
        const slotEndMs = slotStartMs + durationMinutes * 60 * 1000;
        results.push({
          startsAt: new Date(slotStartMs).toISOString(),
          endsAt: new Date(slotEndMs).toISOString(),
        });
      }
    }
  }

  return results;
}

/** Returns UTC bounds [start, end) covering the current calendar month in WIB (Asia/Jakarta). */
export function wibMonthRange(now: Date = new Date()): { start: Date; end: Date } {
  const wib = new Date(now.getTime() + WIB_OFFSET_MS);
  const y = wib.getUTCFullYear();
  const m = wib.getUTCMonth();
  return {
    start: new Date(Date.UTC(y, m, 1) - WIB_OFFSET_MS),
    end: new Date(Date.UTC(y, m + 1, 1) - WIB_OFFSET_MS),
  };
}
