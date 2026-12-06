import { Outlet, useLocation } from 'react-router-dom';

export default function Layout() {
  const { pathname } = useLocation();
  return (
    <div className="steps-shell">
      <main className={pathname === '/' ? 'steps-main' : 'steps-main steps-detail'}>
        <Outlet />
      </main>
    </div>
  );
}
