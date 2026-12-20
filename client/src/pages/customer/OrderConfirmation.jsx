import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, ArrowRight } from 'lucide-react';

const OrderConfirmation = () => {
  const { id } = useParams();

  return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-6">
      <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
        <CheckCircle2 className="w-12 h-12 stroke-[2.5]" />
      </div>

      <div className="space-y-2">
        <h1 className="text-3xl font-black text-primary">Order Placed!</h1>
        <p className="text-sm text-gray-500">
          Your order has been received and sent to the restaurant for preparation.
        </p>
        {id && (
          <p className="text-xs font-semibold text-secondary">
            Order Reference: #{id.slice(-6).toUpperCase()}
          </p>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
        {id && (
          <Link to={`/track-order/${id}`} className="btn-primary flex items-center justify-center gap-2">
            <span>Track Order Status</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
        <Link to="/my-orders" className="btn-outline flex items-center justify-center">
          View All Orders
        </Link>
      </div>
    </div>
  );
};

export default OrderConfirmation;
