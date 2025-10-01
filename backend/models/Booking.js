import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // Contact details provided by the booking user
  contactNumber: { type: String, required: true, trim: true },
  message: { type: String, trim: true },
  preferredDate: { type: Date },
  },
  { timestamps: true }
);

// Prevent duplicate bookings for the same user and property
bookingSchema.index({ user: 1, property: 1 }, { unique: true });

export default mongoose.model('Booking', bookingSchema);
