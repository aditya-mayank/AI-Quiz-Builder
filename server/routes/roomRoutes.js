const express = require('express');
const router = express.Router();
const { createRoom, getPublicRooms, getRoomByCode } = require('../controllers/roomController');
const { verifyToken } = require('../middlewares/verifyToken');

// POST /api/rooms -> create a new room for a quiz
router.post('/', verifyToken, createRoom);

// GET /api/rooms/public -> public discovery feed
router.get('/public', verifyToken, getPublicRooms);

// GET /api/rooms/:roomCode -> validate if a room exists before joining
router.get('/:roomCode', verifyToken, getRoomByCode);

module.exports = router;
