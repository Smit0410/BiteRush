import { Link } from 'react-router-dom';
import { ArrowRight, Utensils, Heart, ShieldCheck, Sparkles } from 'lucide-react';
import SearchBar from '../../components/common/SearchBar';

const Home = () => {
  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary via-slate-900 to-primary text-white py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col items-center text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 text-secondary text-xs font-bold tracking-wide uppercase backdrop-blur-md border border-white/10">
            <Sparkles className="w-4 h-4 text-secondary" />
            <span>Ahmedabad's Best Flavors</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight max-w-3xl leading-tight">
            Delicious Food Delivered to <span className="text-secondary">Your Doorstep</span>
          </h1>

          <p className="text-gray-300 text-base sm:text-lg max-w-2xl leading-relaxed">
            Order from top curated restaurants across Ahmedabad or join our Food for Everyone initiative to reduce food waste.
          </p>

          <div className="w-full max-w-xl pt-4">
            <SearchBar placeholder="Search dishes, restaurants or cuisines..." className="!py-3.5 !px-5 text-base shadow-2xl" />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link to="/restaurants" className="btn-primary flex items-center gap-2">
              <span>Explore Restaurants</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/food-for-everyone" className="px-6 py-3 rounded-xl border-2 border-white/30 text-white font-semibold hover:bg-white hover:text-primary transition-all">
              Food for Everyone
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="card p-8 border border-gray-100 flex flex-col items-center text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-secondary flex items-center justify-center">
              <Utensils className="w-7 h-7" />
            </div>
            <h3 className="font-bold text-lg text-primary">Authentic Food</h3>
            <p className="text-sm text-gray-500">Handcrafted Gujarati thalis, North Indian curries, street snacks, and more.</p>
          </div>

          <div className="card p-8 border border-gray-100 flex flex-col items-center text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-primary flex items-center justify-center">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h3 className="font-bold text-lg text-primary">Fast & Safe Delivery</h3>
            <p className="text-sm text-gray-500">Real-time GPS order tracking and verified professional delivery partners.</p>
          </div>

          <div className="card p-8 border border-gray-100 flex flex-col items-center text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Heart className="w-7 h-7" />
            </div>
            <h3 className="font-bold text-lg text-primary">Food for Everyone</h3>
            <p className="text-sm text-gray-500">Donate surplus meals to nearby verified claimants and earn rewards.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
