const Room = require("./room");
const { MAX_PLAYERS } = require("../config/constants");

class RoomManager {
    constructor(io) {
        this.io = io;
        this.rooms = {};
    }

    findOrCreateRoom() {

        for (let id in this.rooms) {
            const room = this.rooms[id];

            // ✅ only allow join if not locked and not full
            if (!room.state.joinClosed && room.players.length < MAX_PLAYERS) {
                return room;
            }
        }

        // create new room
        const roomId = "room_" + Date.now();
        const newRoom = new Room(roomId, this.io);

        this.rooms[roomId] = newRoom;

        return newRoom;
    }
}

module.exports = RoomManager;