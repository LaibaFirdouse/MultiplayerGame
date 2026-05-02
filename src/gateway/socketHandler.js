const RoomManager = require("../rooms/roomManager");
const logger = require("../utils/logger");
const reconnectService = require("../services/reconnectService");

function setupSocket(io) {
    const roomManager = new RoomManager(io);

    io.on("connection", (socket) => {
        logger.log("Connected:", socket.id);

        socket.on("JOIN_ROOM", async () => {
            // check reconnect first
            const session = await reconnectService.getSession(socket.id);

            let room;

            if (session && roomManager.rooms[session.roomId]) {
                room = roomManager.rooms[session.roomId];
                console.log("Reconnecting player:", socket.id);
            } else {
                room = roomManager.findOrCreateRoom();
            }

            socket.join(room.id);

            const joined = room.addPlayer(socket.id);

            if (!joined) {
                socket.emit("ROOM_FULL");
                return;
            }
            socket.roomId = room.id;

            socket.emit("JOIN_SUCCESS", { roomId: room.id });

            console.log(`Player ${socket.id} joined ${room.id}`);
        });

        socket.on("PLAYER_ACTION", (data) => {
            const roomId = socket.roomId;
            if (!roomId) return;

            io.to(roomId).emit("PLAYER_ACTION", {
                playerId: socket.id,
                action: data,
            });
        });

        socket.on("disconnect", async () => {
            const roomId = socket.roomId;
            if (!roomId) return;

            const room = roomManager.rooms[roomId];
            if (!room) return;

            //  save session instead of deleting immediately
            await reconnectService.saveSession(socket.id, roomId);

            console.log(`Player ${socket.id} disconnected (saved for reconnect)`);

            // delay actual removal
            setTimeout(() => {
                const stillExists = room.state.players[socket.id];
                if (stillExists) {
                    room.removePlayer(socket.id);
                    console.log(`Player ${socket.id} removed after timeout`);
                }
            }, 30000);
        });
    });
}

module.exports = setupSocket;