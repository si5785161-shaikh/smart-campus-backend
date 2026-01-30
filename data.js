// models/data.js
// Comprehensive schemas for Campus Realtime App

const mongoose = require('mongoose');
const { Schema } = mongoose;

// -------------------- Enums --------------------
const STATUS = ['pending', 'open', 'in_progress', 'scheduled', 'completed', 'closed', 'cancelled'];
const MAINT_STATUS = STATUS;
const EVENT_STATUS = ['draft', 'scheduled', 'ongoing', 'completed', 'cancelled'];
const ATTENDANCE_STATUS = ['present', 'absent', 'late', 'excused'];
const NOTIF_STATUS = ['queued', 'sent', 'read', 'archived'];
const PRIORITY = ['low', 'medium', 'high', 'critical'];
const ENERGY_TYPE = ['electricity', 'water', 'gas', 'hvac', 'other'];

// -------------------- Maintenance Schema --------------------
const MaintenanceSchema = new Schema({
    requestId: { type: String, index: true, unique: true, sparse: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    equipment: { type: String, trim: true },
    buildingId: { type: Schema.Types.ObjectId, ref: 'Building' },
    roomId: { type: Schema.Types.ObjectId, ref: 'Room' },
    priority: { type: String, enum: PRIORITY, default: 'medium' },
    status: { type: String, enum: MAINT_STATUS, default: 'open' },
    reportedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User' },
    scheduledAt: { type: Date },
    completedAt: { type: Date },
    estimatedCost: { type: Number, min: 0 },
    actualCost: { type: Number, min: 0 },
    attachments: [{
        filename: String,
        url: String,
        uploadedAt: { type: Date, default: Date.now }
    }],
    comments: [{
        by: { type: Schema.Types.ObjectId, ref: 'User' },
        message: String,
        createdAt: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

// -------------------- Attendance Schema --------------------
const AttendanceSchema = new Schema({
    studentId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    courseId: { type: Schema.Types.ObjectId, ref: 'Course' },
    date: { type: Date, required: true },
    status: { type: String, enum: ATTENDANCE_STATUS, default: 'present' },
    checkInTime: { type: Date },
    checkOutTime: { type: Date },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    remarks: String
}, { timestamps: true });

AttendanceSchema.index({ studentId: 1, date: 1 }, { unique: true, sparse: true });

// -------------------- Notification Schema --------------------
const NotificationSchema = new Schema({
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, enum: ['info', 'warning', 'alert', 'event', 'maintenance'], default: 'info' },
    priority: { type: String, enum: PRIORITY, default: 'medium' },
    sender: { type: Schema.Types.ObjectId, ref: 'User' },
    recipients: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: NOTIF_STATUS, default: 'queued' },
    scheduledAt: Date,
    sentAt: Date,
    expiresAt: Date,
    meta: Schema.Types.Mixed
}, { timestamps: true });

// -------------------- Event Schema --------------------
const EventSchema = new Schema({
    title: { type: String, required: true },
    description: String,
    startAt: { type: Date, required: true },
    endAt: { type: Date },
    location: {
        buildingId: { type: Schema.Types.ObjectId, ref: 'Building' },
        roomId: { type: Schema.Types.ObjectId, ref: 'Room' },
        address: String
    },
    organizer: { type: Schema.Types.ObjectId, ref: 'User' },
    attendees: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    capacity: { type: Number, min: 0 },
    status: { type: String, enum: EVENT_STATUS, default: 'scheduled' },
    priority: { type: String, enum: PRIORITY, default: 'low' },
    tags: [String],
    attachments: [{
        filename: String,
        url: String
    }]
}, { timestamps: true });

EventSchema.index({ startAt: 1, endAt: 1 });

// -------------------- Energy Schema --------------------
const EnergySchema = new Schema({
    meterId: { type: String, required: true, index: true },
    buildingId: { type: Schema.Types.ObjectId, ref: 'Building' },
    type: { type: String, enum: ENERGY_TYPE, default: 'electricity' },
    reading: { type: Number, required: true },
    unit: { type: String, default: 'kWh' },
    consumptionPeriodStart: Date,
    consumptionPeriodEnd: Date,
    cost: { type: Number, min: 0 },
    status: { type: String, enum: ['recorded', 'verified', 'anomaly'], default: 'recorded' },
    notes: String,
    recordedAt: { type: Date, default: Date.now }
}, { timestamps: true });

EnergySchema.index({ meterId: 1, recordedAt: -1 });

// -------------------- Export Models --------------------
const Maintenance = mongoose.model('Maintenance', MaintenanceSchema);
const Attendance = mongoose.model('Attendance', AttendanceSchema);
const Notification = mongoose.model('Notification', NotificationSchema);
const Event = mongoose.model('Event', EventSchema);
const Energy = mongoose.model('Energy', EnergySchema);

module.exports = {
    Maintenance,
    Attendance,
    Notification,
    Event,
    Energy
};