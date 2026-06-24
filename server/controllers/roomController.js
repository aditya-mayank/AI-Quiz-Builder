const Room = require('../models/Room');
const Quiz = require('../models/Quiz');

// Helper to generate a 6-character random alphanumeric string
const generateRoomCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// @desc   Create a new room for a specific quiz
// @route  POST /api/rooms
// @access Private (Host only)
const createRoom = async (req, res, next) => {
  try {
    const { quizId } = req.body;
    
    if (!quizId) {
      return res.status(400).json({ error: 'Quiz ID is required.' });
    }

    const quiz = await Quiz.findById(quizId);
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found.' });
    }

    // Ensure the user creating the room is the host of the quiz
    if (quiz.hostId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to host this quiz.' });
    }

    // Generate a unique room code
    let roomCode;
    let isUnique = false;
    while (!isUnique) {
      roomCode = generateRoomCode();
      const existing = await Room.findOne({ roomCode });
      if (!existing) {
        isUnique = true;
      }
    }

    const room = await Room.create({
      roomCode,
      quizId,
      hostId: req.user.id,
      status: 'waiting',
      players: []
    });

    res.status(201).json({
      success: true,
      data: room
    });

  } catch (error) {
    next(error);
  }
};

// @desc   Get room info by code
// @route  GET /api/rooms/:roomCode
// @access Private
const getRoomByCode = async (req, res, next) => {
  try {
    const { roomCode } = req.params;
    
    // Convert to uppercase since room codes are saved as uppercase
    const room = await Room.findOne({ roomCode: roomCode.toUpperCase() });
    
    if (!room) {
      return res.status(404).json({ error: 'Room not found.' });
    }

    res.status(200).json({
      success: true,
      data: room
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createRoom, getRoomByCode };
