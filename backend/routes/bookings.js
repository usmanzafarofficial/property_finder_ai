import express from 'express';
import Booking from '../models/Booking.js';
import Property from '../models/Property.js';
import auth from '../middleware/auth.js';

const router = express.Router();

// Create a booking
router.post('/', auth, async (req, res) => {
  try {
    const { propertyId, contactNumber, message, preferredDate } = req.body;
    if (!propertyId) return res.status(400).json({ error: 'propertyId is required' });
    if (!contactNumber || String(contactNumber).trim().length < 6) {
      return res.status(400).json({ error: 'A valid contactNumber is required' });
    }

    // Check for existing booking by this user for this property
    const existing = await Booking.findOne({ user: req.user.userId, property: propertyId });
    if (existing) return res.status(409).json({ error: 'You have already booked this property.' });

    const booking = new Booking({
      property: propertyId,
      user: req.user.userId,
      contactNumber: String(contactNumber).trim(),
      message: message ? String(message).trim() : undefined,
      preferredDate: preferredDate ? new Date(preferredDate) : undefined,
    });
    await booking.save();
    const populated = await booking.populate([
      { path: 'property', populate: { path: 'owner', select: 'username email' } },
      { path: 'user', select: '-password' }
    ]);
    res.status(201).json(populated);
  } catch (err) {
    // Handle duplicate key error from unique index
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'You have already booked this property.' });
    }
    res.status(400).json({ error: err.message });
  }
});

// List all bookings (admin only)
router.get('/', auth, async (req, res) => {
  try {
    if (!req.user?.isAdmin) return res.status(403).json({ error: 'Forbidden' });
    const bookings = await Booking.find()
      .populate({ path: 'property', populate: { path: 'owner', select: 'username email' } })
      .populate('user', '-password');
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List current user's bookings
router.get('/mine', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user.userId })
      .populate({ path: 'property', populate: { path: 'owner', select: 'username email' } })
      .populate('user', '-password');
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List bookings for properties owned by current user (owner view)
router.get('/for-my-listings', auth, async (req, res) => {
  try {
    const myProps = await Property.find({ owner: req.user.userId }).select('_id');
    const propIds = myProps.map(p => p._id);
    if (propIds.length === 0) return res.json([]);
    const bookings = await Booking.find({ property: { $in: propIds } })
      .populate({ path: 'property', populate: { path: 'owner', select: 'username email' } })
      .populate('user', '-password');
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a booking (owner or admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate({ path: 'property', select: 'owner' });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    const isBooker = String(booking.user) === req.user.userId;
    const isListingOwner = booking.property && String(booking.property.owner) === req.user.userId;
    const isAdmin = !!req.user?.isAdmin;
    if (!isBooker && !isListingOwner && !isAdmin) return res.status(403).json({ error: 'Forbidden' });

    await booking.deleteOne();
    res.json({ message: 'Booking deleted' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
