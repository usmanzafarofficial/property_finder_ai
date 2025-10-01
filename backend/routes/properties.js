import express from 'express';
import Property from '../models/Property.js';
import multer from 'multer';
import auth from '../middleware/auth.js';

const router = express.Router();

// Multer setup (reuse from app.js if needed)
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// Create Property (protected)
router.post('/', auth, upload.single('image'), async (req, res) => {
    try {
        const { title, price, description, location, bedrooms, bathrooms, squareFeet } = req.body;
        const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';
        const propertyData = {
            title,
            price: price !== undefined ? Number(price) : undefined,
            description,
            imageUrl,
            owner: req.user.userId
        };
        // Only attach optional fields if provided
        if (location) propertyData.location = location;
        if (bedrooms !== undefined && bedrooms !== '') propertyData.bedrooms = Number(bedrooms);
        if (bathrooms !== undefined && bathrooms !== '') propertyData.bathrooms = Number(bathrooms);
        if (squareFeet !== undefined && squareFeet !== '') propertyData.squareFeet = Number(squareFeet);

        const property = new Property(propertyData);
        await property.save();
        res.status(201).json(property);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Get properties owned by current user (protected)
router.get('/mine', auth, async (req, res) => {
    try {
        const props = await Property.find({ owner: req.user.userId });
        res.json(props);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get All Properties (public)
router.get('/', async (req, res) => {
    const properties = await Property.find().populate('owner', 'username email');
    res.json(properties);
});

// Update Property (owner-only)
router.put('/:id', auth, upload.single('image'), async (req, res) => {
    try {
        const prop = await Property.findById(req.params.id);
        if (!prop) return res.status(404).json({ error: 'Property not found' });
        if (String(prop.owner) !== req.user.userId) return res.status(403).json({ error: 'Forbidden' });

        const { title, price, description, location, bedrooms, bathrooms, squareFeet } = req.body;
        const updateData = {};
        if (title) updateData.title = title;
        if (price !== undefined && price !== '') updateData.price = Number(price);
        if (description) updateData.description = description;
        if (location) updateData.location = location;
        if (bedrooms !== undefined && bedrooms !== '') updateData.bedrooms = Number(bedrooms);
        if (bathrooms !== undefined && bathrooms !== '') updateData.bathrooms = Number(bathrooms);
        if (squareFeet !== undefined && squareFeet !== '') updateData.squareFeet = Number(squareFeet);
        if (req.file) updateData.imageUrl = `/uploads/${req.file.filename}`;

        const updated = await Property.findByIdAndUpdate(req.params.id, updateData, { new: true });
        res.json(updated);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Delete Property (owner-only)
router.delete('/:id', auth, async (req, res) => {
    try {
        const prop = await Property.findById(req.params.id);
        if (!prop) return res.status(404).json({ error: 'Property not found' });
        if (String(prop.owner) !== req.user.userId) return res.status(403).json({ error: 'Forbidden' });

        await prop.deleteOne();
        res.json({ message: 'Property deleted' });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

export default router;