import React from 'react';
import { Utensils, HeartHandshake, ShieldCheck, Zap, Users, Award } from 'lucide-react';

const TEAM = [
  {
    name: 'Smit Patel',
    role: 'Founder & CEO',
    bio: 'Passionate about bridging culinary delights and lightning-speed logistics across Ahmedabad.',
    avatar: '👨‍💼',
  },
  {
    name: 'Aarav Shah',
    role: 'Head of Operations',
    bio: 'Oversees seamless food delivery and rider partner safety networks.',
    avatar: '🚴‍♂️',
  },
  {
    name: 'Riya Mehta',
    role: 'Chief Food Curator',
    bio: 'Connects the most authentic local food creators and restaurants with BiteRush foodies.',
    avatar: '👩‍🍳',
  },
  {
    name: 'Devansh Joshi',
    role: 'Lead Architect',
    bio: 'Architecting fast, reliable, real-time ordering and live-tracking experiences.',
    avatar: '💻',
  },
];

const VALUES = [
  {
    icon: Zap,
    title: 'Superfast Delivery',
    description: 'We strive to deliver fresh, piping-hot food at record speeds with smart route optimization.',
  },
  {
    icon: ShieldCheck,
    title: 'Hygiene & Quality First',
    description: 'We partner strictly with certified and verified restaurants adhering to highest hygiene standards.',
  },
  {
    icon: HeartHandshake,
    title: 'Food For Everyone',
    description: 'Our community mission actively connects surplus food with those in need to eradicate hunger.',
  },
  {
    icon: Award,
    title: 'Customer Delight',
    description: 'Transparent pricing, round-the-clock support, and loyalty rewards that value every single bite.',
  },
];

const AboutPage = () => {
  return (
    <div className="min-h-screen bg-[#FBF5E9] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-16">
        {/* Hero Section */}
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <span className="bg-[#B4691F]/10 text-[#B4691F] font-bold text-xs uppercase px-3 py-1 rounded-full">
            Our Story & Vision
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#4B1416] tracking-tight">
            Revolutionizing How Ahmedabad Eats
          </h1>
          <p className="text-gray-600 text-base sm:text-lg leading-relaxed">
            Born out of a deep love for authentic Gujarati heritage and vibrant culinary diversity, BiteRush connects hungry food lovers with local gems and world-class kitchens in record time.
          </p>
        </div>

        {/* Story Card */}
        <div className="bg-white rounded-3xl p-8 sm:p-12 shadow-sm border border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#4B1416]">
              From Manek Chowk to Modern Kitchens
            </h2>
            <p className="text-gray-600 text-sm leading-relaxed">
              BiteRush started in the bustling lanes of Ahmedabad. We noticed that while great food was everywhere, getting it swiftly and reliably without compromising freshness was often a challenge.
            </p>
            <p className="text-gray-600 text-sm leading-relaxed">
              We engineered a dedicated platform designed for the unique palate of Ahmedabad—from midnight Maskabun cravings to royal Gujarati Thalis and spicy Kathiyawadi treats.
            </p>
            <div className="pt-2 flex items-center gap-6">
              <div>
                <span className="text-3xl font-black text-[#B4691F]">500+</span>
                <p className="text-xs text-gray-400 font-medium uppercase mt-0.5">Kitchen Partners</p>
              </div>
              <div className="h-8 w-px bg-slate-200" />
              <div>
                <span className="text-3xl font-black text-[#4B1416]">50k+</span>
                <p className="text-xs text-gray-400 font-medium uppercase mt-0.5">Delighted Users</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-[#4B1416] to-[#6B1D1D] rounded-3xl p-8 text-white flex flex-col justify-center items-center text-center space-y-4 min-h-[300px]">
            <span className="text-6xl">🍲</span>
            <blockquote className="italic text-amber-100 text-sm max-w-sm">
              "Great food brings people together. Our purpose is to ensure great meals reach every doorstep with warmth and speed."
            </blockquote>
            <span className="text-xs font-bold text-[#B4691F] uppercase tracking-wider">
              - The BiteRush Manifesto
            </span>
          </div>
        </div>

        {/* Core Values */}
        <div>
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#4B1416]">What Drives Us Forward</h2>
            <p className="text-gray-500 text-xs sm:text-sm mt-1">Our guiding principles shaping every delivery</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((val) => {
              const IconComp = val.icon;
              return (
                <div
                  key={val.title}
                  className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow"
                >
                  <div className="w-12 h-12 rounded-xl bg-orange-100 text-[#B4691F] flex items-center justify-center mb-4">
                    <IconComp className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-base text-[#4B1416] mb-2">{val.title}</h3>
                  <p className="text-xs text-gray-500 leading-relaxed">{val.description}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Team Section */}
        <div>
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#4B1416]">Meet the Team</h2>
            <p className="text-gray-500 text-xs sm:text-sm mt-1">The passionate food enthusiasts powering BiteRush</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {TEAM.map((member) => (
              <div
                key={member.name}
                className="bg-white rounded-2xl p-6 text-center shadow-sm border border-slate-100 flex flex-col items-center"
              >
                <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center text-4xl mb-4 shadow-inner">
                  {member.avatar}
                </div>
                <h3 className="font-bold text-base text-[#4B1416]">{member.name}</h3>
                <span className="text-xs font-semibold text-[#B4691F] mb-2">{member.role}</span>
                <p className="text-xs text-gray-500 leading-relaxed">{member.bio}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;
