import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import dishService from '../../services/dishService';
import restaurantService from '../../services/restaurantService';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { useToast } from '../../components/common/Toast';

const DishForm = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    price: '',
    description: '',
    isVeg: true,
    spiceLevel: 'medium',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) {
      dishService.getById(id).then((res) => {
        const d = res?.data || res;
        if (d) {
          setFormData({
            name: d.name || '',
            price: d.price || '',
            description: d.description || '',
            isVeg: d.isVeg ?? true,
            spiceLevel: d.spiceLevel || 'medium',
          });
        }
      });
    }
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = new FormData();
      payload.append('name', formData.name);
      payload.append('price', formData.price);
      payload.append('description', formData.description);
      payload.append('isVeg', formData.isVeg);
      payload.append('spiceLevel', formData.spiceLevel);

      if (isEdit) {
        await dishService.update(id, payload);
        addToast('Dish updated successfully!', 'success');
      } else {
        await dishService.create(payload);
        addToast('Dish created successfully!', 'success');
      }
      navigate('/restaurant/menu');
    } catch (err) {
      addToast(err?.message || 'Failed to save dish', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-black text-primary">{isEdit ? 'Edit Dish' : 'Add New Dish'}</h1>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 border border-gray-100 bg-white space-y-4">
        <Input
          label="Dish Name *"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          required
        />
        <Input
          label="Price (₹) *"
          type="number"
          value={formData.price}
          onChange={(e) => setFormData({ ...formData, price: e.target.value })}
          required
        />
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Diet Type</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="isVeg"
                checked={formData.isVeg === true}
                onChange={() => setFormData({ ...formData, isVeg: true })}
              />
              <span>Vegetarian</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="isVeg"
                checked={formData.isVeg === false}
                onChange={() => setFormData({ ...formData, isVeg: false })}
              />
              <span>Non-Vegetarian</span>
            </label>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
          <textarea
            rows={3}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="input-field"
          />
        </div>
        <div className="flex justify-end gap-3 pt-4">
          <Button variant="ghost" onClick={() => navigate('/restaurant/menu')}>Cancel</Button>
          <Button type="submit" loading={loading}>{isEdit ? 'Update Dish' : 'Create Dish'}</Button>
        </div>
      </form>
    </div>
  );
};

export default DishForm;
