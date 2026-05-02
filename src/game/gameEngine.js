function distance(a, b) {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function startWave(room, wave) {
    room.state.enemies = {};

    for (let i = 0; i < 10; i++) {
        const id = "E_" + wave + "_" + i;

        room.state.enemies[id] = {
            x: Math.random() * 600,
            y: Math.random() * 400,
            health: 50 + wave * 20,
            alive: true
        };
    }

    room.state.currentWave = wave;
}

function processGame(room) {
    const players = room.state.players;

    if (!room.state.gameStarted) return;


    if (!room.state.currentWave) {
        startWave(room, 1);
    }

    const enemies = room.state.enemies || {};


    const alivePlayers = Object.keys(players).filter(id => players[id].alive);
    const aliveEnemies = Object.keys(enemies).filter(id => enemies[id].alive);


    alivePlayers.forEach(id => {
        const p = players[id];

        p.x += (Math.random() - 0.5) * 5;
        p.y += (Math.random() - 0.5) * 5;

        p.x = Math.max(10, Math.min(590, p.x));
        p.y = Math.max(10, Math.min(390, p.y));
    });


    aliveEnemies.forEach(eid => {
        const enemy = enemies[eid];

        let nearest = null;
        let minDist = Infinity;

        alivePlayers.forEach(pid => {
            const d = distance(enemy, players[pid]);
            if (d < minDist) {
                minDist = d;
                nearest = players[pid];
            }
        });

        if (nearest) {
            const dx = nearest.x - enemy.x;
            const dy = nearest.y - enemy.y;

            enemy.x += dx * 0.02;
            enemy.y += dy * 0.02;
        }
    });


    const playerAttack = alivePlayers.length * 4;
    const enemyAttack = aliveEnemies.length * (1.5 + room.state.currentWave);


    aliveEnemies.forEach(eid => {
        enemies[eid].health -= playerAttack / Math.max(aliveEnemies.length, 1);

        if (enemies[eid].health <= 0 && enemies[eid].alive) {
            enemies[eid].alive = false;
        }
    });


    alivePlayers.forEach(pid => {
        players[pid].health -= enemyAttack / Math.max(alivePlayers.length, 1);

        if (players[pid].health <= 0 && players[pid].alive) {
            players[pid].alive = false;

            room.io.to(room.id).emit("PLAYER_ELIMINATED", {
                playerId: pid
            });
        }
    });


    const remainingPlayers = Object.keys(players).filter(id => players[id].alive);
    const remainingEnemies = Object.keys(enemies).filter(id => enemies[id].alive);


    if (remainingPlayers.length === 0) {
        if (room.state.gameEnding) return;
        room.state.gameEnding = true;


        room.io.to(room.id).emit("GAME_STATE_UPDATE", {
            players,
            enemies,
            wave: room.state.currentWave
        });


        setTimeout(() => {
            room.io.to(room.id).emit("GAME_END", { result: "LOSE" });
            room.state.gameStarted = false;
            room.state.gameEnded = true;
            room.state.joinClosed = true;
            room.state.currentWave = null;
        }, 500);

        return;
    }


    if (remainingEnemies.length === 0) {
        if (room.state.currentWave === 2) {

            room.io.to(room.id).emit("GAME_STATE_UPDATE", {
                players,
                enemies,
                wave: room.state.currentWave
            });

            setTimeout(() => {
                room.io.to(room.id).emit("GAME_END", { result: "WIN" });
                room.state.gameStarted = false;
                room.state.gameEnded = true;
                room.state.joinClosed = true;
                room.state.currentWave = null;
            }, 500);

            return;

        } else {
            startWave(room, room.state.currentWave + 1);
        }
    }


    room.io.to(room.id).emit("GAME_STATE_UPDATE", {
        players,
        enemies,
        wave: room.state.currentWave
    });
}

module.exports = processGame;