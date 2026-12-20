const Spinner = ({ fullScreen = false, size = 'md' }) => {
  const sizes = { sm: 'h-5 w-5', md: 'h-8 w-8', lg: 'h-12 w-12' };
  const spinner = (
    <div className={`animate-spin rounded-full border-4 border-gray-200 border-t-secondary ${sizes[size]}`} />
  );
  if (fullScreen) return <div className="fixed inset-0 flex items-center justify-center bg-white/80 z-50">{spinner}</div>;
  return <div className="flex items-center justify-center p-8">{spinner}</div>;
};

export default Spinner;
