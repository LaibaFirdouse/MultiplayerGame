const { TICK_RATE } = require("../config/constants");
const processGame = require("./gameEngine");

function startGameLoop(room) {
    setInterval(() => {
        if (!room) return;

        processGame(room);
    }, TICK_RATE);
}

module.exports = startGameLoop;