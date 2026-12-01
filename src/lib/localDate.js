import { format } from 'date-fns';

export function localDate(date = new Date()) {
  return format(date, 'yyyy-MM-dd');
}
