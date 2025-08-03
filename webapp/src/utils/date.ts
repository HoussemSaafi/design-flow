import dayjs from 'dayjs';
import { useI18n } from 'vue-i18n';
import dayOfYear from 'dayjs/plugin/dayOfYear';
import isToday from 'dayjs/plugin/isToday';
import isYesterday from 'dayjs/plugin/isYesterday';
import relativeTime from 'dayjs/plugin/relativeTime';
import advancedFormat from 'dayjs/plugin/advancedFormat';

dayjs.extend(dayOfYear);
dayjs.extend(isToday);
dayjs.extend(isYesterday);
dayjs.extend(relativeTime);
dayjs.extend(advancedFormat);

export const formatAsCalendarDate = (targetDate: Date) => {
  const { t } = useI18n();

  const parsedDate = dayjs(targetDate);
  if (parsedDate.isToday()) {
    return t('chat.date_format.today');
  }

  if (parsedDate.isYesterday()) {
    return t('chat.date_format.yesterday');
  }

  const targetYear = parsedDate.year();
  const currentYear = dayjs().year();

  return parsedDate.format(targetYear === currentYear ? 'dddd, MMM Do' : 'MMM Do, YYYY');
};

const getFirstDateOfDay = (date: dayjs.Dayjs) => {
  return dayjs(date).set('hour', 0).set('minute', 0).set('second', 0).set('millisecond', 0);
};

const getFirstDateOfWeek = (date: dayjs.Dayjs) => {
  const dayOfWeek = date.day();
  return getFirstDateOfDay(date).subtract(dayOfWeek - 1, 'day');
};

const getFirstDateOfMonth = (date: dayjs.Dayjs) => {
  const dayInMonth = date.date();
  const start = getFirstDateOfDay(date).subtract(dayInMonth - 1, 'day');
  return start;
};

const getFirstDateOfYear = (date: dayjs.Dayjs) => {
  const dayInYear = date.dayOfYear();
  return getFirstDateOfDay(date).subtract(dayInYear - 1, 'day');
};

interface DateKeyParser {
  // get the first day of the interval according to the key, like first day of the week, month, year...
  parse: (date: dayjs.Dayjs) => dayjs.Dayjs,
  // check if the date is current interval, for instance, if the date is in this week, month, year...
  isCurrent: (date: dayjs.Dayjs) => boolean,
}

const intervalMap: Record<string, DateKeyParser> = {
  'day': {
    parse: getFirstDateOfDay,
    isCurrent: (date: dayjs.Dayjs) => date.isToday() || date.isYesterday(),
  },
  'week': {
    parse: getFirstDateOfWeek,
    isCurrent: (date: dayjs.Dayjs) => {
      return date.isSame(dayjs(), 'week');
    },
  },
  'month': {
    parse: getFirstDateOfMonth,
    isCurrent: (date: dayjs.Dayjs) => {
      return date.isSame(dayjs(), 'month');
    },
  },
  'year': {
    parse: getFirstDateOfYear,
    isCurrent: (date: dayjs.Dayjs) => {
      return date.isSame(dayjs(), 'year');
    },
  },
};

const intervalKeys = ['day', 'week', 'month', 'year'];

export interface GroupMeta {
  id: string;
  date: Date;
}

export interface DateGroup<T> extends GroupMeta {
  items: T[];
}

export const groupByDate = <InputItem, OutputItem>(options: {
  list: Array<InputItem>,
  dateKey: string,
  dateInterval?: string,
  mapper?: (item: InputItem, groupMeta: GroupMeta) => OutputItem,
}) => {
  const { list, dateKey, dateInterval: dateInterval = 'day', mapper } = options;
  const groups = {} as Record<string, DateGroup<OutputItem>>;
  type Interval = { key: string, parser: DateKeyParser; };
  const intervals: Interval[] = [];

  // parse interval
  const intervalCheck: Record<string, boolean> = {};
  const possibleIntervalKeys = dateInterval.split(' ');
  possibleIntervalKeys.forEach((key) => {
    intervalCheck[key] = true;
  });

  // check and load required intervals
  intervalKeys.forEach((key) => {
    if (intervalCheck[key]) {
      intervals.push({
        key,
        parser: intervalMap[key],
      });
    }
  });

  const intervalLength = intervals.length;

  // check if it is today
  list.forEach((item) => {
    const itemDate = dayjs((item as InputItem & { [key: string]: Date; })[dateKey]);
    let intervalIndex = 0;
    let interval: Interval | undefined;
    // find correct the interval
    while (intervalIndex < intervalLength) {
      interval = intervals[intervalIndex];
      const isCurrent = interval.parser.isCurrent(itemDate);
      if (isCurrent) {
        break;
      }
      intervalIndex++;
    }

    const { parser } = interval ?? intervals[intervalLength - 1];
    const startDayjsDate = parser.parse(itemDate);
    const startDate = startDayjsDate.toDate();
    const startDateStr: string = startDayjsDate.toISOString();

    const newItem = mapper ? mapper(item, {
      id: startDateStr,
      date: startDate,
    }) : item as unknown as OutputItem;
    const group = groups[startDateStr] ?? {
      id: startDateStr,
      date: startDate,
      items: []
    };
    group.items.push(newItem);
    groups[startDateStr] = group;
  });

  return groups;
};
