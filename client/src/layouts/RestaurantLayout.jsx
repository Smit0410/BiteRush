import { Outlet } from 'react-router-dom';
import RestaurantSidebar from '../components/sidebars/RestaurantSidebar';

const RestaurantLayout = () => (
  <div className="flex flex-col lg:flex-row min-h-screen bg-[#FBF5E9]">
    <RestaurantSidebar />
    <main className="flex-1 min-w-0 overflow-auto">
      <Outlet />
    </main>
  </div>
);

export default RestaurantLayout;
