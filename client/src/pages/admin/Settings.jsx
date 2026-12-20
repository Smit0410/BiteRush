import Button from '../../components/common/Button';
import Input from '../../components/common/Input';

const Settings = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-3xl font-black text-primary">System Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Configure default commission, delivery rates, and platform limits</p>
      </div>

      <div className="card p-6 border border-gray-100 bg-white space-y-6">
        <h3 className="font-bold text-base text-primary">Operational Parameters</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Default Delivery Fee (₹)" defaultValue="30" />
          <Input label="Platform Commission Rate (%)" defaultValue="15" />
          <Input label="Minimum Order Value (₹)" defaultValue="100" />
          <Input label="Food Donation Reward (Points)" defaultValue="50" />
        </div>
        <div className="flex justify-end pt-2">
          <Button>Save System Settings</Button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
