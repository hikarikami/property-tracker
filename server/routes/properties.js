const express = require('express');
const db = require('../db');

const router = express.Router();

const VALID_PROPERTY_TYPES = ['unit_multi_floor', 'unit_single_floor', 'apartment', 'townhouse', 'house', 'other'];
const VALID_FLOORING_TYPES = ['no_carpet', 'some_carpet', 'full_carpet', 'unknown'];
const VALID_STATUSES = ['considering', 'inspecting', 'applied', 'didnt_like', 'rejected'];

router.get('/meta', (req, res) => {
  res.json({
    propertyTypes: VALID_PROPERTY_TYPES,
    flooringTypes: VALID_FLOORING_TYPES,
    statuses: VALID_STATUSES,
  });
});

router.get('/', async (req, res, next) => {
  try {
    const { status, suburb, sort, order } = req.query;
    res.json(await db.listProperties({ status, suburb, sort, order }));
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const property = await db.getProperty(req.params.id);
    if (!property) return res.status(404).json({ error: 'Not found' });
    res.json(property);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { street_address, suburb } = req.body;
    if (!street_address || !suburb) {
      return res.status(400).json({ error: 'street_address and suburb are required' });
    }
    const property = await db.addProperty(req.body);
    res.status(201).json(property);
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const property = await db.updateProperty(req.params.id, req.body);
    if (!property) return res.status(404).json({ error: 'Not found' });
    res.json(property);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const ok = await db.deleteProperty(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Not found' });
    res.status(204).end();
  } catch (err) { next(err); }
});

module.exports = router;
