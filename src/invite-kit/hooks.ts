import { useMemo } from 'react';
import { useInvite } from './provider';
import { eventTime } from './time';

/** The event's date and time, formatted in its own timezone. */
export function useEventTime() {
  const { event } = useInvite();
  return useMemo(() => eventTime(event), [event]);
}

/** Calendar links: the .ics file (personal links) and Google Calendar. */
export function useCalendar() {
  return useInvite().calendar;
}

/** The map link, or null when the address is hidden (open links). */
export function useMapLink(): string | null {
  return useInvite().event.mapUrl;
}
