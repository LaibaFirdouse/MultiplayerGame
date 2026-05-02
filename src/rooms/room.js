const { TICK_RATE } = require("../config/constants");
const startGameLoop = require("../game/gameLoop");

class Room {
    constructor(id, io) {
        this.id = id;
        this.io = io;
        this.players = [];

        this.state = {
            players: {},
            gameStarted: false,
            gameEnded: false,
            startTime: null,
            currentWave: null,
            minPlayers: 5,
            maxPlayers: 50,
            lobbyStarted: false,
            lobbyStartTime: null,
            lobbyDuration: 10000, // 10 sec
            lobbyInterval: null,
            joinClosed: false,

        };


        startGameLoop(this);
    }


    addPlayer(playerId) {

        if (this.players.length >= this.state.maxPlayers) return false;

        this.players.push(playerId);

        this.state.players[playerId] = {
            alive: true,
            x: Math.random() * 600,
            y: Math.random() * 400,
            health: 100
        };



        const count = this.players.length;

        if (this.state.joinClosed || this.state.gameEnded) {
            return false;
        }
        // SEND STATE ALWAYS 
        this.io.to(this.id).emit("GAME_STATE_UPDATE", {
            players: this.state.players
        });
        this.io.to(playerId).emit("GAME_STATE_UPDATE", {
            players: this.state.players
        });

        if (!this.state.lobbyStarted) {
            this.startLobbyTimer();
        }
        // WAITING STATE
        if (!this.state.gameStarted) {

            this.io.to(this.id).emit("WAITING", {
                current: count,
                required: this.state.minPlayers
            });


            if (this.state.joinClosed === true) {
                this.startGame();
            }

        }

        return true;
    }
    startGame() {
        if (this.state.gameStarted) return;

        this.state.gameStarted = true;




        if (this.state.lobbyInterval) {
            clearInterval(this.state.lobbyInterval);
        }

        this.io.to(this.id).emit("GAME_START");
    }

    removePlayer(playerId) {
        delete this.state.players[playerId];
        this.players = this.players.filter((id) => id !== playerId);
    }
    startLobbyTimer() {
        this.state.lobbyStarted = true;
        this.state.lobbyStartTime = Date.now();

        this.state.lobbyInterval = setInterval(() => {

            const elapsed = Date.now() - this.state.lobbyStartTime;
            const remaining = Math.max(0, this.state.lobbyDuration - elapsed);

            //  Only send if game NOT started
            if (!this.state.gameStarted) {
                this.io.to(this.id).emit("LOBBY_TIMER", {
                    remaining: Math.ceil(remaining / 1000)
                });
            }

            if (remaining <= 0) {
                clearInterval(this.state.lobbyInterval);
                this.state.joinClosed = true;
                this.startGame();
            }

        }, 1000);
    }
}

module.exports = Room;