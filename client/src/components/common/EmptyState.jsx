const EmptyState = ({ icon: Icon, title, message, action, actionLabel }) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    {Icon && (
      <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
        <Icon className="w-10 h-10 text-gray-400" />
      </div>
    )}
    <h3 className="text-xl font-semibold text-gray-700 mb-2">{title}</h3>
    <p className="text-gray-500 mb-6 max-w-md">{message}</p>
    {action && (
      <button onClick={action} className="btn-primary" type="button">
        {actionLabel}
      </button>
    )}
  </div>
);

export default EmptyState;
