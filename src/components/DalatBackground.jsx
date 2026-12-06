import { useEffect, useState } from 'react';

const photos = {
  morning: 'https://images.unsplash.com/photo-1652829792640-e13de2991e17',
  afternoon: 'https://images.unsplash.com/photo-1688952397229-d4260e2630ba',
  evening: 'https://images.unsplash.com/photo-1763263148120-c007ba681182',
};

function currentPeriod() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  return hour >= 12 && hour < 18 ? 'afternoon' : 'evening';
}

export default function DalatBackground() {
  const [period, setPeriod] = useState(currentPeriod);

  useEffect(() => {
    const update = () => setPeriod(currentPeriod());
    const timer = window.setInterval(update, 30000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  const photo = photos[period];
  return (
    <picture className="steps-dalat-background" aria-hidden="true">
      <source media="(max-width: 42rem)" srcSet={photo + '?auto=format&fit=crop&w=960&q=75'} />
      <img src={photo + '?auto=format&fit=crop&w=1920&q=76'} alt="" decoding="async" />
    </picture>
  );
}
