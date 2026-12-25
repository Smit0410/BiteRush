import { Outlet } from 'react-router-dom';
import DeliverySidebar from '../components/sidebars/DeliverySidebar';

const DeliveryLayout = () => (
  <div className="flex flex-col lg:flex-row min-h-screen bg-[#FBF5E9]">
    <DeliverySidebar />
    <main className="flex-1 min-w-0 overflow-auto">
      <Outlet />
    </main>
  </div>
);

export default DeliveryLayout;
