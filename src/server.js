const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const setupSocket = require("./gateway/socketHandler");
const { connectRedis } = require("./config/redis");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: { origin: "*" },
});

app.use(express.static("public"));

app.get("/", (req, res) => {
    res.send("Game server running 🚀");
});

setupSocket(io);

connectRedis();
server.listen(3000, () => {
    console.log("Server running on port 3000");
});