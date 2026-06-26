/**
 * In-memory state manager for live quiz rooms.
 * We use this to avoid hitting the database constantly during the rapid live gameplay.
 */

// activeRooms maps roomCode (string) -> RoomState object
const activeRooms = new Map();

// Difficulty-based time limits (in seconds)
const TIME_LIMITS = {
  easy: 15,
  medium: 30,
  hard: 45,
};

const getTimeLimit = (difficulty) => TIME_LIMITS[difficulty] || 15;

/*
RoomState shape:
{
  roomCode: string,
  hostSocketId: string,
  status: 'waiting' | 'active' | 'reviewing' | 'finished',
  difficulty: 'easy' | 'medium' | 'hard',
  currentQuestionIndex: number,
  timeLimit: number,
  questions: Array<{ questionText, options, correctAnswer, explanation }>,
  players: Map<socketId, { userId, username, score, currentAnswer, hasAnswered }>,
  timerId: NodeJS.Timeout | null,
  autoAdvanceTimerId: NodeJS.Timeout | null,
  timeRemaining: number
}
*/

const createRoomState = (roomCode, hostSocketId, questions, difficulty, roomId, quizId, scheduledStartTime) => {
  const initLimit = questions[0]?.timeLimit || getTimeLimit(difficulty);
  const roomState = {
    roomCode,
    hostSocketId,
    roomId,
    quizId,
    scheduledStartTime: scheduledStartTime ? new Date(scheduledStartTime).getTime() : Date.now() + 5 * 60000,
    status: 'waiting',
    difficulty: difficulty || 'medium',
    currentQuestionIndex: 0,
    timeLimit: initLimit,
    questions,
    players: new Map(), // socketId -> player details
    timerId: null,
    autoAdvanceTimerId: null,
    timeRemaining: initLimit,
  };
  activeRooms.set(roomCode, roomState);
  return roomState;
};

const getRoomState = (roomCode) => {
  return activeRooms.get(roomCode);
};

const removeRoomState = (roomCode) => {
  const room = activeRooms.get(roomCode);
  if (room) {
    if (room.timerId) clearInterval(room.timerId);
    if (room.autoAdvanceTimerId) clearTimeout(room.autoAdvanceTimerId);
    if (room.hostTimeoutId) clearTimeout(room.hostTimeoutId);
  }
  activeRooms.delete(roomCode);
};

// Returns a deduplicated player list sorted by score
const getPlayerList = (roomCode) => {
  const room = getRoomState(roomCode);
  if (!room) return [];
  const unique = new Map();
  for (const p of room.players.values()) {
    const key = (p.userId ? p.userId.toString() : null) || p.username;
    // Prefer live socket connection over static db_ entry
    if (!unique.has(key) || !p.socketId?.startsWith('db_')) {
      unique.set(key, p);
    }
  }
  return Array.from(unique.values()).sort((a, b) => b.score - a.score);
};

module.exports = {
  activeRooms,
  createRoomState,
  getRoomState,
  removeRoomState,
  getPlayerList,
  getTimeLimit,
};
