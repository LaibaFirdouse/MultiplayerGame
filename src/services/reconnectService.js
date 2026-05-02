const { client } = require("../config/redis");

const SESSION_TTL = 30; // seconds

async function saveSession(playerId, roomId) {
    await client.set(
        `player:${playerId}`,
        JSON.stringify({ roomId }),
        {
            EX: SESSION_TTL,
        }
    );
}

async function getSession(playerId) {
    const data = await client.get(`player:${playerId}`);
    return data ? JSON.parse(data) : null;
}

module.exports = {
    saveSession,
    getSession,
};