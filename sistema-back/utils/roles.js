const ROLES_VALIDOS = ['paciente', 'admin', 'secretaria', 'recetario', 'arancelamiento', 'terminal'];
const ROLES_ESPECIALES = ['admin', 'secretaria', 'recetario', 'terminal', 'arancelamiento'];
const MAX_ROLES_ADICIONALES = 3;

/**
 * Devuelve la lista única de roles efectivos del usuario (rol principal primero + adicionales).
 */
function obtenerRolesUsuario(usuario) {
  if (!usuario) return [];
  const principal = ROLES_VALIDOS.includes(usuario.rol) ? usuario.rol : 'paciente';
  const adicionales = Array.isArray(usuario.rolesAdicionales) ? usuario.rolesAdicionales : [];
  const set = new Set([principal]);

  for (const r of adicionales) {
    if (typeof r === 'string' && ROLES_VALIDOS.includes(r.trim()) && !set.has(r.trim())) {
      set.add(r.trim());
    }
  }
  return Array.from(set);
}

/**
 * Normaliza y valida los roles adicionales: únicos, válidos, sin repetir el rol principal y máximo 3.
 */
function normalizarRolesAdicionales(rolPrincipal, rolesAdicionales) {
  const principal = ROLES_VALIDOS.includes(rolPrincipal) ? rolPrincipal : 'paciente';
  if (rolesAdicionales === undefined || rolesAdicionales === null) {
    return [];
  }
  if (!Array.isArray(rolesAdicionales)) {
    const err = new Error('El campo rolesAdicionales debe ser una lista');
    err.statusCode = 400;
    throw err;
  }

  const limpios = [];
  const vistos = new Set([principal]);

  for (const item of rolesAdicionales) {
    if (typeof item !== 'string') continue;
    const rol = item.trim();
    if (!rol) continue;
    if (!ROLES_VALIDOS.includes(rol)) {
      const err = new Error(`Rol inválido: ${rol}`);
      err.statusCode = 400;
      throw err;
    }
    if (!vistos.has(rol)) {
      vistos.add(rol);
      limpios.push(rol);
    }
  }

  if (limpios.length > MAX_ROLES_ADICIONALES) {
    const err = new Error(`Se pueden asignar como máximo ${MAX_ROLES_ADICIONALES} roles adicionales`);
    err.statusCode = 400;
    throw err;
  }

  return limpios;
}

/**
 * Verifica si la petición pertenece a un usuario con rol admin (principal o adicional).
 */
function esAdminRequest(req) {
  if (!req) return false;
  if (Array.isArray(req.userRoles) && req.userRoles.includes('admin')) return true;
  return req.userRol === 'admin';
}

/**
 * Verifica si el usuario posee al menos uno de los roles indicados.
 */
function usuarioTieneAlgunRol(usuario, rolesPermitidos = []) {
  const roles = obtenerRolesUsuario(usuario);
  return rolesPermitidos.some((r) => roles.includes(r));
}

/**
 * Construye el filtro MongoDB para buscar usuarios que posean alguno de los roles indicados.
 */
function queryTieneRol(rolesList = []) {
  return {
    $or: [
      { rol: { $in: rolesList } },
      { rolesAdicionales: { $in: rolesList } }
    ]
  };
}

module.exports = {
  ROLES_VALIDOS,
  ROLES_ESPECIALES,
  MAX_ROLES_ADICIONALES,
  obtenerRolesUsuario,
  normalizarRolesAdicionales,
  esAdminRequest,
  usuarioTieneAlgunRol,
  queryTieneRol
};
