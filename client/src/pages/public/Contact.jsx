import { Mail, Phone, MapPin } from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';

const Contact = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-extrabold text-primary">Contact Support</h1>
        <p className="text-sm text-gray-500 mt-1">We are here to assist you 24/7 with any order or platform questions.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="card p-8 border border-gray-100 bg-white space-y-6">
          <h3 className="font-bold text-lg text-primary">Get in Touch</h3>
          <div className="space-y-4 text-sm text-gray-600">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-secondary" />
              <span>support@biterush.in</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-secondary" />
              <span>+91 79 2630 0000</span>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-secondary" />
              <span>Navrangpura, Ahmedabad, Gujarat 380009</span>
            </div>
          </div>
        </div>

        <form onSubmit={(e) => e.preventDefault()} className="card p-8 border border-gray-100 bg-white space-y-4">
          <Input label="Your Name" placeholder="e.g. Rahul Sharma" />
          <Input label="Email Address" type="email" placeholder="rahul@example.com" />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Message</label>
            <textarea rows={4} placeholder="How can we help?" className="input-field" />
          </div>
          <Button type="submit" className="w-full">Send Message</Button>
        </form>
      </div>
    </div>
  );
};

export default Contact;
