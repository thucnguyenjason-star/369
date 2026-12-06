const solarObservances = {
  '1/1': 'New Year’s Day',
  '3/8': 'International Women’s Day',
  '4/30': 'Reunification Day',
  '5/1': 'International Workers’ Day',
  '6/1': 'International Children’s Day',
  '9/2': 'Vietnam National Day',
  '10/20': 'Vietnamese Women’s Day',
  '11/20': 'Vietnamese Teachers’ Day',
  '12/25': 'Christmas Day',
};

const lunarObservances = {
  '1/1': 'Lunar New Year',
  '1/2': 'Lunar New Year',
  '1/3': 'Lunar New Year',
  '1/15': 'Lantern Festival',
  '3/10': 'Hung Kings’ Commemoration Day',
  '4/15': 'Vesak',
  '5/5': 'Double Fifth Festival',
  '7/15': 'Vu Lan Festival',
  '8/15': 'Mid-Autumn Festival',
};

export function dashboardObservances(month, day, lunar) {
  return [
    solarObservances[month + '/' + day],
    lunar.isLeap ? undefined : lunarObservances[lunar.month + '/' + lunar.date],
  ].filter(Boolean).join(' · ');
}
