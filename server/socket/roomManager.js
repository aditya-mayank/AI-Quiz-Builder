/**
 * In-memory state manager for live quiz rooms.
 * We use this to avoid hitting the database constantly during the rapid live gameplay.
 */

// activeRooms maps roomCode (string) -> RoomState object
const activeRooms = new Map();

/*
RoomState shape:
{
  roomCode: string,
  hostSocketId: string,
  status: 'waiting' | 'active' | 'finished',
  currentQuestionIndex: number,
  questions: Array<{ questionText, options, correctAnswer, explanation }>,
  players: Map<socketId, { userId, username, score, hasAnswered }>,
  timerId: NodeJS.Timeout | null,
  timeRemaining: number
}
*/

const createRoomState = (roomCode, hostSocketId, questions) => {
  const roomState = {
    roomCode,
    hostSocketId,
    status: 'waiting',
    currentQuestionIndex: 0,
    questions,
    players: new Map(), // socketId -> player details
    timerId: null,
    timeRemaining: 15,
  };
  activeRooms.set(roomCode, roomState);
  return roomState;
};

const getRoomState = (roomCode) => {
  return activeRooms.get(roomCode);
};

const removeRoomState = (roomCode) => {
  const room = activeRooms.get(roomCode);
  if (room && room.timerId) {
    clearInterval(room.timerId);
  }
  activeRooms.delete(roomCode);
};

// Returns a safe version of the player list (converted from Map to Array)
const getPlayerList = (roomCode) => {
  const room = getRoomState(roomCode);
  if (!room) return [];
  return Array.from(room.players.values()).sort((a, b) => b.score - a.score);
};

module.exports = {
  activeRooms,
  createRoomState,
  getRoomState,
  removeRoomState,
  getPlayerList
};
