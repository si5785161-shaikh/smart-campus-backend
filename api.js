// routes/apiRouter.js
// Usage: const apiRouter = require('./routes/apiRouter')(io, { Maintenance, Attendance, Notification, Event, Energy });
const express = require("express");
const router = express.Router();

// Import models from data.js
const { Maintenance, Event } = require("../models/data");

// API to create a new maintenance request
router.post("/maintenance", async (req, res) => {
  const newRequest = await Maintenance.create(req.body);

  // Emit real-time update to all clients
  const io = req.app.get("io");
  io.emit("maintenance-update", newRequest);

  res.json(newRequest);
});

// API to get all maintenance requests
router.get("/maintenance", async (req, res) => {
  const data = await Maintenance.find();
  res.json(data);
});

// Export router to be used in server.js
module.exports = router;




const express = require('express');

module.exports = (io, models) => {
    if (!io) throw new Error('Socket.IO instance required');
    const { Maintenance, Attendance, Notification, Event: CampusEvent, Energy } = models;
    const router = express.Router();

    const sendError = (res, err) => res.status(500).json({ error: err.message || err });

    // --- Maintenance Requests ---
    router.get('/maintenance', async (req, res) => {
        try {
            const items = await Maintenance.find(req.query).sort({ createdAt: -1 });
            res.json(items);
        } catch (err) { sendError(res, err); }
    });

    router.get('/maintenance/:id', async (req, res) => {
        try {
            const item = await Maintenance.findById(req.params.id);
            if (!item) return res.status(404).json({ error: 'Not found' });
            res.json(item);
        } catch (err) { sendError(res, err); }
    });

    router.post('/maintenance', async (req, res) => {
        try {
            const created = await Maintenance.create(req.body);
            io.emit('maintenance:created', created);
            res.status(201).json(created);
        } catch (err) { sendError(res, err); }
    });

    router.put('/maintenance/:id', async (req, res) => {
        try {
            const updated = await Maintenance.findByIdAndUpdate(req.params.id, req.body, { new: true });
            if (!updated) return res.status(404).json({ error: 'Not found' });
            io.emit('maintenance:updated', updated);
            res.json(updated);
        } catch (err) { sendError(res, err); }
    });

    router.delete('/maintenance/:id', async (req, res) => {
        try {
            const deleted = await Maintenance.findByIdAndDelete(req.params.id);
            if (!deleted) return res.status(404).json({ error: 'Not found' });
            io.emit('maintenance:deleted', deleted);
            res.json({ success: true });
        } catch (err) { sendError(res, err); }
    });

    // --- Attendance Marking ---
    router.get('/attendance', async (req, res) => {
        try {
            const filters = {};
            if (req.query.userId) filters.userId = req.query.userId;
            if (req.query.date) filters.date = req.query.date;
            const list = await Attendance.find(filters).sort({ date: -1, createdAt: -1 });
            res.json(list);
        } catch (err) { sendError(res, err); }
    });

    router.post('/attendance/mark', async (req, res) => {
        try {
            // Expect { userId, date, status, meta }
            const created = await Attendance.create(req.body);
            io.emit('attendance:marked', created);
            res.status(201).json(created);
        } catch (err) { sendError(res, err); }
    });

    router.put('/attendance/:id', async (req, res) => {
        try {
            const updated = await Attendance.findByIdAndUpdate(req.params.id, req.body, { new: true });
            if (!updated) return res.status(404).json({ error: 'Not found' });
            io.emit('attendance:updated', updated);
            res.json(updated);
        } catch (err) { sendError(res, err); }
    });

    router.delete('/attendance/:id', async (req, res) => {
        try {
            const deleted = await Attendance.findByIdAndDelete(req.params.id);
            if (!deleted) return res.status(404).json({ error: 'Not found' });
            io.emit('attendance:deleted', deleted);
            res.json({ success: true });
        } catch (err) { sendError(res, err); }
    });

    // --- Campus Notifications ---
    router.get('/notifications', async (req, res) => {
        try {
            const notes = await Notification.find(req.query).sort({ createdAt: -1 });
            res.json(notes);
        } catch (err) { sendError(res, err); }
    });

    router.post('/notifications', async (req, res) => {
        try {
            const created = await Notification.create(req.body);
            // Broadcast a push-style event
            io.emit('notification:created', created);
            res.status(201).json(created);
        } catch (err) { sendError(res, err); }
    });

    router.put('/notifications/:id', async (req, res) => {
        try {
            const updated = await Notification.findByIdAndUpdate(req.params.id, req.body, { new: true });
            if (!updated) return res.status(404).json({ error: 'Not found' });
            io.emit('notification:updated', updated);
            res.json(updated);
        } catch (err) { sendError(res, err); }
    });

    router.delete('/notifications/:id', async (req, res) => {
        try {
            const deleted = await Notification.findByIdAndDelete(req.params.id);
            if (!deleted) return res.status(404).json({ error: 'Not found' });
            io.emit('notification:deleted', deleted);
            res.json({ success: true });
        } catch (err) { sendError(res, err); }
    });

    // --- Event Management ---
    router.get('/events', async (req, res) => {
        try {
            const q = {};
            if (req.query.date) q.date = req.query.date;
            const events = await CampusEvent.find(q).sort({ start: 1 });
            res.json(events);
        } catch (err) { sendError(res, err); }
    });

    router.get('/events/:id', async (req, res) => {
        try {
            const ev = await CampusEvent.findById(req.params.id);
            if (!ev) return res.status(404).json({ error: 'Not found' });
            res.json(ev);
        } catch (err) { sendError(res, err); }
    });

    router.post('/events', async (req, res) => {
        try {
            const created = await CampusEvent.create(req.body);
            io.emit('event:created', created);
            res.status(201).json(created);
        } catch (err) { sendError(res, err); }
    });

    router.put('/events/:id', async (req, res) => {
        try {
            const updated = await CampusEvent.findByIdAndUpdate(req.params.id, req.body, { new: true });
            if (!updated) return res.status(404).json({ error: 'Not found' });
            io.emit('event:updated', updated);
            res.json(updated);
        } catch (err) { sendError(res, err); }
    });

    router.delete('/events/:id', async (req, res) => {
        try {
            const deleted = await CampusEvent.findByIdAndDelete(req.params.id);
            if (!deleted) return res.status(404).json({ error: 'Not found' });
            io.emit('event:deleted', deleted);
            res.json({ success: true });
        } catch (err) { sendError(res, err); }
    });

    // --- Energy Monitoring ---
    router.get('/energy', async (req, res) => {
        try {
            const q = {};
            if (req.query.from || req.query.to) {
                q.timestamp = {};
                if (req.query.from) q.timestamp.$gte = new Date(req.query.from);
                if (req.query.to) q.timestamp.$lte = new Date(req.query.to);
            }
            const readings = await Energy.find(q).sort({ timestamp: -1 }).limit(parseInt(req.query.limit || 100));
            res.json(readings);
        } catch (err) { sendError(res, err); }
    });

    router.post('/energy', async (req, res) => {
        try {
            const created = await Energy.create(req.body);
            io.emit('energy:reading', created);
            res.status(201).json(created);
        } catch (err) { sendError(res, err); }
    });

    router.get('/energy/stats', async (req, res) => {
        try {
            const match = {};
            if (req.query.from || req.query.to) {
                match.timestamp = {};
                if (req.query.from) match.timestamp.$gte = new Date(req.query.from);
                if (req.query.to) match.timestamp.$lte = new Date(req.query.to);
            }
            const stats = await Energy.aggregate([
                { $match: match },
                {
                    $group: {
                        _id: null,
                        avgValue: { $avg: '$value' },
                        minValue: { $min: '$value' },
                        maxValue: { $max: '$value' },
                        count: { $sum: 1 }
                    }
                }
            ]);
            const result = stats[0] || { avgValue: 0, minValue: 0, maxValue: 0, count: 0 };
            io.emit('energy:stats', result);
            res.json(result);
        } catch (err) { sendError(res, err); }
    });

    router.delete('/energy/:id', async (req, res) => {
        try {
            const deleted = await Energy.findByIdAndDelete(req.params.id);
            if (!deleted) return res.status(404).json({ error: 'Not found' });
            io.emit('energy:deleted', deleted);
            res.json({ success: true });
        } catch (err) { sendError(res, err); }
    });

    return router;
};