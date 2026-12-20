import { useState } from 'react';
import { Package, MapPin, Clock, Heart } from 'lucide-react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import donationService from '../../services/donationService';
import { useToast } from '../common/Toast';

const ClaimModal = ({ isOpen, onClose, donation, onClaimSuccess }) => {
  const { addToast } = useToast();
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  if (!donation) return null;

  const id = donation._id;
  const foodName = donation.foodName || 'Food Item';
  const quantity = `${donation.quantity || 1} ${donation.unit || 'servings'}`;
  const donorName = donation.donor?.name || 'Kind Donor';
  const pickupArea = donation.pickupAddress?.area || donation.pickupAddress?.city || 'Ahmedabad';

  const handleClaim = async () => {
    setLoading(true);
    try {
      await donationService.claim(id, message);
      addToast('Donation claimed successfully! Please coordinate pickup on time.', 'success');
      setMessage('');
      onClaimSuccess?.();
      onClose();
    } catch (err) {
      addToast(err?.message || 'Failed to claim food donation', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Claim Food Donation" size="md">
      <div className="space-y-5">
        {/* Donation Highlights Card */}
        <div className="p-4 rounded-xl bg-orange-50/70 border border-orange-100 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center text-secondary shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-bold text-base text-primary truncate">{foodName}</h4>
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-secondary text-white shrink-0">
                {quantity}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Donated by {donorName}</p>

            <div className="flex items-center gap-1.5 text-xs text-gray-600 mt-2">
              <MapPin className="w-3.5 h-3.5 text-secondary" />
              <span>{pickupArea}</span>
            </div>
          </div>
        </div>

        {/* Message for Donor */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Note for Donor (Optional)
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            placeholder="Introduce your organization or specify your pickup ETA..."
            className="input-field text-sm"
          />
        </div>

        {/* Commitment note */}
        <p className="text-xs text-gray-500 bg-gray-50 p-3 rounded-xl flex items-center gap-2">
          <Heart className="w-4 h-4 text-secondary shrink-0" />
          <span>
            By claiming, you agree to collect the food within the availability window to ensure it stays fresh and reaches those in need.
          </span>
        </p>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleClaim} loading={loading}>
            Confirm Claim
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ClaimModal;
