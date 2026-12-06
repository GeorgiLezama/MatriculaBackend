const express = require('express');

const router = express.Router();

router.get('/itsAlive', (req, res) => {

    res.status(200).json({
        success: true,
        message: 'The server is alive!',
        timestamp: new Date().toISOString()
    });

});

module.exports = router;
