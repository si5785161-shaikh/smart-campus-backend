// server.js - Node.js Express + Socket.IO campus real-time server
require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const mongoose = require("mongoose");

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGODB_URI; 

if (!MONGO_URI) {
    console.error("❌ MONGODB_URI is not defined");
    process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json());

// Health check route
app.get("/", (_req, res) =>
    res.json({ status: "Campus realtime server running" })
);

// Attach io later
let io;

// Generic API endpoints emitting realtime events via Socket.IO
const createEndpoint = (path, channel) => {
    app.post(path, (req, res) => {
        const payload = req.body || {};
        const room = payload.room;
        if (room) io.to(room).emit(channel, payload);
        else io.emit(channel, payload);
        return res.status(200).json({ emitted: channel, payload });
    });
};

// Define endpoints
createEndpoint("/api/maintenance", "maintenance:update");
createEndpoint("/api/attendance", "attendance:update");
createEndpoint("/api/notifications", "notification:new");
createEndpoint("/api/events", "event:update");
createEndpoint("/api/energy", "energy:update");

// Create HTTP server and attach Socket.IO
const server = http.createServer(app);
io = new Server(server, { cors: { origin: "*" } });

// Optional: load external routes
try {
    const apiRoutes = require("./routes/api");
    app.use("/api", apiRoutes);
} catch {
    console.log("No additional API routes found, skipping.");
}

// Socket.IO connection handling
io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id}`);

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

    const events = [
        "maintenance:update",
        "attendance:update",
        "notification:new",
        "event:update",
        "energy:update",
    ];

    events.forEach((event) => {
        socket.on(event, (data) => {
            const room = data?.room;
            if (room) socket.to(room).emit(event, data);
            else socket.broadcast.emit(event, data);
        });
    });

    socket.on("disconnect", (reason) => {
        console.log(`Socket disconnected: ${socket.id} (${reason})`);
    });
});

// Connect to MongoDB and start server
(async function start() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log("✅ MongoDB connected");

        server.listen(PORT, () => {
            console.log(`✅ Server listening on port ${PORT}`);
        });
    } catch (err) {
        console.error("❌ Failed to start server:", err);
        process.exit(1);
    }
})();

// Graceful shutdown
const shutdown = async () => {
    console.log("⚡ Shutting down...");
    await mongoose.disconnect();
    server.close(() => {
        console.log("✅ HTTP server closed");
        process.exit(0);
    });
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);