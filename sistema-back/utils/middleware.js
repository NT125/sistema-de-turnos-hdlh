const jwt = require('jsonwebtoken');

function asignarUsuarioDesdePayload(req, payload) {
    req.userId = payload.paciente_id;
    req.userRol = payload.paciente_rol;
    req.userRoles = Array.isArray(payload.paciente_roles) && payload.paciente_roles.length > 0
        ? payload.paciente_roles
        : (payload.paciente_rol ? [payload.paciente_rol] : []);
}

const checkToken = (req, res, next) => {
    if (!req.headers['authorization']) {
        return res.status(401).json({
            error: 'Debes incluir la cabecera con el token'
        });
    }
    const token = req.headers['authorization'];
    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        asignarUsuarioDesdePayload(req, payload);
    } catch (error) {
        return res.status(401).json({ error: 'El token no es correcto' });
    }
    next();
};

const extractUserIfPresent = (req, res, next) => {
    const token = req.headers['authorization'];
    if (token) {
        try {
            const payload = jwt.verify(token, process.env.JWT_SECRET);
            asignarUsuarioDesdePayload(req, payload);
        } catch (error) {
            // Token ausente o expirado: continuar sin usuario autenticado
        }
    }
    next();
};

module.exports = { checkToken, extractUserIfPresent };
