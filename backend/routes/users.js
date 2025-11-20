const express = require('express');
const router = express.Router();
const controller = require('../controllers/users');

router.post('/fetch', controller.fetchAndInsert);
router.get('/', controller.listUsers);
router.put('/:uuid', controller.updateUser);

module.exports = router;
