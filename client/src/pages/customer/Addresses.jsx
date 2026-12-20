import { useState, useEffect } from 'react';
import { MapPin, Plus, Trash2 } from 'lucide-react';
import userService from '../../services/userService';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { useToast } from '../../components/common/Toast';

const Addresses = () => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newAddr, setNewAddr] = useState({ label: 'Home', line1: '', area: '', city: 'Ahmedabad', pincode: '' });
  const { addToast } = useToast();

  const fetchAddresses = async () => {
    try {
      const res = await userService.getAddresses();
      const list = res?.data || res || [];
      setAddresses(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await userService.addAddress(newAddr);
      addToast('Address saved successfully!', 'success');
      setShowAdd(false);
      setNewAddr({ label: 'Home', line1: '', area: '', city: 'Ahmedabad', pincode: '' });
      fetchAddresses();
    } catch (err) {
      addToast(err?.message || 'Failed to save address', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await userService.deleteAddress(id);
      addToast('Address removed', 'info');
      fetchAddresses();
    } catch (err) {
      addToast('Failed to delete address', 'error');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
        <div>
          <h1 className="text-3xl font-black text-primary">Saved Addresses</h1>
          <p className="text-sm text-gray-500 mt-0.5">Quickly select a destination at checkout</p>
        </div>
        <Button onClick={() => setShowAdd(!showAdd)} className="!text-xs flex items-center gap-1.5">
          <Plus className="w-4 h-4" />
          <span>{showAdd ? 'Cancel' : 'Add New Address'}</span>
        </Button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="card p-6 border border-gray-100 bg-white space-y-4">
          <h3 className="font-bold text-sm text-primary">New Delivery Location</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Label (e.g. Home, Work)"
              value={newAddr.label}
              onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })}
              required
            />
            <Input
              label="Address Line 1"
              value={newAddr.line1}
              onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })}
              required
            />
            <Input
              label="Area"
              value={newAddr.area}
              onChange={(e) => setNewAddr({ ...newAddr, area: e.target.value })}
              required
            />
            <Input
              label="Pincode"
              value={newAddr.pincode}
              onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit">Save Address</Button>
          </div>
        </form>
      )}

      {loading ? (
        <Spinner />
      ) : addresses.length === 0 ? (
        <div className="card p-8 border border-gray-100 bg-white text-center text-gray-500 text-sm">
          No saved addresses yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div key={addr._id || addr.id} className="card p-5 border border-gray-100 bg-white flex items-start justify-between">
              <div className="space-y-1">
                <span className="px-2 py-0.5 rounded-md bg-secondary/10 text-secondary text-xs font-bold uppercase">
                  {addr.label || 'Address'}
                </span>
                <p className="text-sm font-semibold text-gray-800 pt-1">{addr.line1}</p>
                <p className="text-xs text-gray-500">{addr.area}, {addr.city} {addr.pincode}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(addr._id || addr.id)}
                className="text-gray-400 hover:text-red-500 p-1"
                title="Delete address"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Addresses;
