import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <h1 className="text-8xl font-black text-secondary">404</h1>
      <h2 className="text-2xl font-bold text-primary mt-4">Page Not Found</h2>
      <p className="text-gray-500 max-w-md mt-2 text-sm">
        Oops! The page you are looking for seems to have vanished or been moved.
      </p>
      <Link to="/" className="btn-primary mt-6 inline-flex items-center gap-2">
        <Home className="w-4 h-4" />
        <span>Return to Home</span>
      </Link>
    </div>
  );
};

export default NotFound;
