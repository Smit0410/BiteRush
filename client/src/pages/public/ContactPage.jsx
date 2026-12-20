import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send, MessageSquare, Clock, CheckCircle } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Toast from '../../components/common/Toast';

const CONTACT_INFO = [
  {
    icon: Phone,
    title: 'Call Us',
    details: '+91 79 2658 9000',
    subtext: 'Mon-Sun from 9am to 11pm',
  },
  {
    icon: Mail,
    title: 'Email Support',
    details: 'support@biterush.in',
    subtext: 'We respond within 2-4 hours',
  },
  {
    icon: MapPin,
    title: 'Headquarters',
    details: 'SG Highway, Bodakdev',
    subtext: 'Ahmedabad, Gujarat 380054',
  },
  {
    icon: Clock,
    title: 'Delivery Hours',
    details: '7:00 AM - 2:00 AM',
    subtext: 'Open 365 days a year',
  },
];

const ContactPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [toast, setToast] = useState(null);

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Full name is required';
    if (!formData.email.trim()) {
      errs.email = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errs.email = 'Please provide a valid email';
    }
    if (!formData.subject.trim()) errs.subject = 'Subject is required';
    if (!formData.message.trim() || formData.message.trim().length < 10) {
      errs.message = 'Message must be at least 10 characters long';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) {
      setToast({ message: 'Please fill in all required fields correctly', type: 'error' });
      return;
    }

    setSubmitting(true);
    // Simulate inquiry dispatch
    setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
      setToast({ message: 'Thank you! Your message has been sent to our support team.', type: 'success' });
      setFormData({ name: '', email: '', subject: '', message: '' });
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-[#FBF5E9] py-12 px-4 sm:px-6 lg:px-8">
      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      <div className="max-w-6xl mx-auto space-y-12">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto">
          <span className="text-xs uppercase font-bold tracking-widest text-[#B4691F] bg-orange-100/60 px-3 py-1 rounded-full">
            Get in Touch
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#4B1416] mt-3">
            We'd Love to Hear From You
          </h1>
          <p className="text-gray-500 text-sm mt-2">
            Have questions about an order, restaurant partnership, or feedback? Send us a message and our Ahmedabad team will assist you.
          </p>
        </div>

        {/* Contact Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {CONTACT_INFO.map((item) => {
            const IconComp = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center flex flex-col items-center"
              >
                <div className="w-12 h-12 rounded-xl bg-amber-50 text-[#4B1416] flex items-center justify-center mb-3">
                  <IconComp className="w-6 h-6 text-[#B4691F]" />
                </div>
                <h2 className="font-bold text-sm text-[#4B1416]">{item.title}</h2>
                <p className="font-semibold text-gray-800 text-sm mt-1">{item.details}</p>
                <p className="text-xs text-gray-400 mt-0.5">{item.subtext}</p>
              </div>
            );
          })}
        </div>

        {/* Form and Map Placeholder Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form */}
          <div className="lg:col-span-7 bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
            <h2 className="text-xl font-bold text-[#4B1416] mb-6 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#B4691F]" /> Send us an Inquiry
            </h2>

            {submitted && (
              <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-200 text-green-800 text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                <span>Message received! Our team will contact you shortly via email.</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Your Name *</label>
                  <Input
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your name"
                    error={errors.name}
                  />
                  {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Email Address *</label>
                  <Input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                    error={errors.email}
                  />
                  {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Subject *</label>
                <Input
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="e.g. Order Inquiry, Restaurant Partnering, Feedback"
                  error={errors.subject}
                />
                {errors.subject && <p className="text-red-500 text-xs mt-1">{errors.subject}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Message *</label>
                <textarea
                  name="message"
                  rows={5}
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="How can we assist you today? Provide details here..."
                  className={`w-full text-xs sm:text-sm p-3.5 rounded-xl border ${
                    errors.message ? 'border-red-500' : 'border-gray-200'
                  } focus:ring-2 focus:ring-[#4B1416] outline-none transition`}
                />
                {errors.message && <p className="text-red-500 text-xs mt-1">{errors.message}</p>}
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#4B1416] hover:bg-[#6B1D1D] text-white py-3 rounded-xl font-bold text-sm shadow flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Sending Message...' : 'Send Message'}
                </Button>
              </div>
            </form>
          </div>

          {/* Map and Office Details */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-4">
              <h2 className="text-lg font-bold text-[#4B1416]">Find Us in Ahmedabad</h2>
              <p className="text-xs text-gray-500">
                Centrally located near SG Highway for quick coordination with partner restaurants and fleet logistics.
              </p>

              {/* Map Placeholder Div */}
              <div className="w-full h-64 bg-slate-100 rounded-2xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 p-4 text-center">
                <MapPin className="w-10 h-10 text-[#B4691F] mb-2" />
                <span className="font-bold text-sm text-slate-600">Map Placeholder</span>
                <span className="text-xs text-slate-400 mt-1">Bodakdev, SG Highway, Ahmedabad</span>
              </div>
            </div>

            <div className="bg-gradient-to-r from-[#4B1416] to-amber-900 rounded-3xl p-6 text-white space-y-2">
              <h4 className="font-bold text-sm text-[#B4691F]">Are You a Restaurant Owner?</h4>
              <p className="text-xs text-amber-100 leading-relaxed">
                Expand your reach and serve thousands of food lovers across Ahmedabad with BiteRush.
              </p>
              <div className="pt-2">
                <a
                  href="/register"
                  className="inline-block bg-white text-[#4B1416] font-bold text-xs px-4 py-2 rounded-lg hover:bg-slate-100 transition"
                >
                  Register Your Restaurant
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
