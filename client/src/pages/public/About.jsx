const About = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-extrabold text-primary">About BiteRush</h1>
        <p className="text-sm text-gray-500 mt-1">Delivering happiness, one bite at a time in Ahmedabad.</p>
      </div>

      <div className="card p-8 border border-gray-100 bg-white space-y-4 text-gray-700 leading-relaxed text-sm">
        <p>
          Founded in Ahmedabad, Gujarat, <strong>BiteRush</strong> is designed to elevate the local culinary scene by connecting discerning food lovers with authentic home-grown restaurants, iconic sweet shops, and popular street corners.
        </p>
        <p>
          We pride ourselves on our distinctive design, prompt deliveries, and our core social purpose: <em>Food for Everyone</em>. Through this module, excess fresh food from catering events and restaurants is channelled to community shelters and individuals, drastically curbing food wastage.
        </p>
      </div>
    </div>
  );
};

export default About;
