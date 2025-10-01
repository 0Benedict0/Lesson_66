const express = require('express');
const router = express.Router();
const Item = require('../models/Item');

// -------  CURSOR example: stream results instead of fetching all ----------//
router.get('/cursor', async (req, res, next) => {
  try {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.write('[');
    let first = true;
    const cursor = Item.find({}).cursor();
    for (let doc = await cursor.next(); doc != null; doc = await cursor.next()) {
      if (!first) res.write(',');
      res.write(JSON.stringify(doc));
      first = false;
    }
    res.write(']');
    res.end();
  } catch (err) {
    next(err);
  }
});

//-------- AGGREGATION example: statistics about items -------//
router.get('/stats', async (req, res, next) => {
  try {
    const stats = await Item.aggregate([
      {
        $group: {
          _id: null,
          totalCount: { $sum: 1 },
          avgTitleLength: { $avg: { $strLenCP: "$title" } },
          uniqueTitles: { $addToSet: "$title" }
        }
      },
      {
        $project: {
          _id: 0,
          totalCount: 1,
          avgTitleLength: 1,
          uniqueTitleCount: { $size: "$uniqueTitles" }
        }
      }
    ]);
    res.json({ success: true, stats: stats[0] || {} });
  } catch (err) {
    next(err);
  }
});

// -------- Existing CRUD + render -------- //
router.get('/', async (req, res, next) => {
  try {
    const items = await Item.find({}).sort({ createdAt: -1 }).lean();
    res.render('items', { items });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
