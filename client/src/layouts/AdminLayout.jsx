import { Outlet } from 'react-router-dom';
import AdminSidebar from '../components/sidebars/AdminSidebar';

const AdminLayout = () => (
  <div className="flex flex-col lg:flex-row min-h-screen bg-[#FBF5E9]">
    <AdminSidebar />
    <main className="flex-1 min-w-0 overflow-auto">
      <Outlet />
    </main>
  </div>
);

export default AdminLayout;
