const verificarApiKey = (req, res, next) => {
    const apiKey = req.header('x-api-key');

    if (!apiKey) {
        return res.status(401).json({
            success: false,
            message: 'API key no proporcionada'
        });
    }

    if (apiKey !== process.env.API_KEY) {
        return res.status(401).json({
            success: false,
            message: 'API key invalida'
        });
    }

    next();
};

module.exports = verificarApiKey;
