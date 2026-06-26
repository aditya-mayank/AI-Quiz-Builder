const express = require('express');
const router = express.Router();
const { createRoom, getPublicRooms, getRoomByCode, registerParticipant, unregisterParticipant } = require('../controllers/roomController');
const { verifyToken } = require('../middlewares/verifyToken');

// POST /api/rooms -> create a new room for a quiz
router.post('/', verifyToken, createRoom);

// GET /api/rooms/public -> public discovery feed
router.get('/public', verifyToken, getPublicRooms);

// POST /api/rooms/:roomCode/register -> register participant
router.post('/:roomCode/register', verifyToken, registerParticipant);

// POST /api/rooms/:roomCode/unregister -> unregister participant
router.post('/:roomCode/unregister', verifyToken, unregisterParticipant);

// GET /api/rooms/:roomCode -> validate if a room exists before joining
router.get('/:roomCode', verifyToken, getRoomByCode);

module.exports = router;
