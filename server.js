// server.js - Single-file Node.js Express + Socket.IO campus real-time server
require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const mongoose = require("mongoose");

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/campus";
const PORT = process.env.PORT || 5000;

const app = express();
app.use(cors());
app.use(express.json());

// Simple health route
app.get("/", (_req, res) => res.json({ status: "Campus realtime server running" }));

// Generic API endpoints that will emit realtime events via Socket.IO.
// Note: req.io is attached after io is created below.
app.post("/api/maintenance", (req, res) => {
    const payload = req.body || {};
    const room = payload.room; // optional target room
    const channel = "maintenance:update";
    if (room) req.io.to(room).emit(channel, payload);
    else req.io.emit(channel, payload);
    return res.status(200).json({ emitted: channel, payload });
});

app.post("/api/attendance", (req, res) => {
    const payload = req.body || {};
    const room = payload.room;
    const channel = "attendance:update";
    if (room) req.io.to(room).emit(channel, payload);
    else req.io.emit(channel, payload);
    return res.status(200).json({ emitted: channel, payload });
});

app.post("/api/notifications", (req, res) => {
    const payload = req.body || {};
    const room = payload.room;
    const channel = "notification:new";
    if (room) req.io.to(room).emit(channel, payload);
    else req.io.emit(channel, payload);
    return res.status(200).json({ emitted: channel, payload });
});

app.post("/api/events", (req, res) => {
    const payload = req.body || {};
    const room = payload.room;
    const channel = "event:update";
    if (room) req.io.to(room).emit(channel, payload);
    else req.io.emit(channel, payload);
    return res.status(200).json({ emitted: channel, payload });
});

app.post("/api/energy", (req, res) => {
    const payload = req.body || {};
    const room = payload.room;
    const channel = "energy:update";
    if (room) req.io.to(room).emit(channel, payload);
    else req.io.emit(channel, payload);
    return res.status(200).json({ emitted: channel, payload });
});

// Create HTTP server and attach Socket.IO
const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: "*" },
});

// Expose io instance to routes via middleware (use _res to avoid unused-var linter)
app.use((req, _res, next) => {
    req.io = io;
    next();
});

// If you have a routes file that expects req.io, this ensures it's available
try {
    const apiRoutes = require("./routes/api");
    app.use("/api", apiRoutes);
} catch (e) {
    // If routes/api doesn't exist, continue without failing
}

// Socket.IO connection handling
io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Allow clients to join "rooms" (e.g., building IDs, classes, groups)
    socket.on("joinRoom", (room) => {
        if (!room) return;
        socket.join(room);
        socket.emit("joinedRoom", { room });
    });

    socket.on("leaveRoom", (room) => {
        if (!room) return;
        socket.leave(room);
        socket.emit("leftRoom", { room });
    });

    // Client-to-server events that server rebroadcasts to other clients
    socket.on("maintenance:update", (data) => {
        const room = data && data.room;
        if (room) socket.to(room).emit("maintenance:update", data);
        else socket.broadcast.emit("maintenance:update", data);
    });

    socket.on("attendance:update", (data) => {
        const room = data && data.room;
        if (room) socket.to(room).emit("attendance:update", data);
        else socket.broadcast.emit("attendance:update", data);
    });

    socket.on("notification:new", (data) => {
        const room = data && data.room;
        if (room) socket.to(room).emit("notification:new", data);
        else socket.broadcast.emit("notification:new", data);
    });

    socket.on("event:update", (data) => {
        const room = data && data.room;
        if (room) socket.to(room).emit("event:update", data);
        else socket.broadcast.emit("event:update", data);
    });

    socket.on("energy:update", (data) => {
        const room = data && data.room;
        if (room) socket.to(room).emit("energy:update", data);
        else socket.broadcast.emit("energy:update", data);
    });

    socket.on("disconnect", (reason) => {
        console.log(`Socket disconnected: ${socket.id} (${reason})`);
    });
});

// Connect to MongoDB and start server
(async function start() {
    try {
        await mongoose.connect(MONGO_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log("Connected to MongoDB");

        server.listen(PORT, () => {
            console.log(`Server listening on port ${PORT}`);
        });
    } catch (err) {
        console.error("Failed to start server:", err);
        process.exit(1);
    }
})();

// Graceful shutdown
process.on("SIGINT", async () => {
    console.log("Shutting down...");
    await mongoose.disconnect();
    server.close(() => {
        console.log("HTTP server closed");
        process.exit(0);
    });
});