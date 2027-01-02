import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { PortalFlight } from './CosmicPortal';

export default function Layout() {
  const { pathname } = useLocation();
  const [flight, setFlight] = useState(null);
  return (
    <div className="steps-shell">
      <main inert={!!flight} className={pathname === '/' ? 'steps-main' : 'steps-main steps-detail'}>
        <Outlet context={setFlight} />
      </main>
      {flight && <PortalFlight flight={flight} setFlight={setFlight} />}
    </div>
  );
}
