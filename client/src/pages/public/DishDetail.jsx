import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import dishService from '../../services/dishService';
import Spinner from '../../components/common/Spinner';
import DishCard from '../../components/dish/DishCard';

const DishDetail = () => {
  const { id } = useParams();
  const [dish, setDish] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDish = async () => {
      try {
        const res = await dishService.getById(id);
        setDish(res?.data || res);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchDish();
  }, [id]);

  if (loading) return <Spinner fullScreen />;
  if (!dish) return <div className="text-center py-20">Dish not found.</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <DishCard dish={dish} />
    </div>
  );
};

export default DishDetail;
