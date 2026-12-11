export interface PrestacionItem {
  _id?: string;
  item: number;
  codigo: string;
  descripcion: string;
  honorarios: number;
  gastos: number;
  medicacion: number;
  total: number;
  activo?: boolean;
}

export interface ProfesionalStaff {
  _id?: string;
  nombre: string;
  especialidad: string;
  subespecialidad?: string;
  matricula: string;
  dedicacion?: string;
  tipoAtencion?: string;
  vigenciaEspecialidad?: string;
  activo?: boolean;
}

export interface ObraSocialArancel {
  _id?: string;
  nombre: string;
  observacion: string;
  activo?: boolean;
}

export interface TipoPacienteArancel {
  id: string;
  nombre: string;
  porcentajeRecargo: number;
  descripcion: string;
}

export const ARANCEL_TIPOS_DATA: TipoPacienteArancel[] = [
  {
    id: 'particular',
    nombre: 'Paciente Particular',
    porcentajeRecargo: 0,
    descripcion: 'Valor base del nomenclador (+0%)'
  },
  {
    id: 'extranjero',
    nombre: 'Paciente Extranjero',
    porcentajeRecargo: 50,
    descripcion: 'Recargo +50% sobre el nomenclador'
  },
  {
    id: 'medicina_laboral',
    nombre: 'Paciente Medicina Laboral',
    porcentajeRecargo: 20,
    descripcion: 'Recargo +20% sobre el nomenclador'
  }
];

export interface ItemCobroArancelamiento {
  item: number;
  codigo: string;
  descripcion: string;
  profesionalMatricula?: string;
  profesionalNombre?: string;
  profesionalEspecialidad?: string;
  honorarios: number;
  gastos: number;
  medicacion: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  porcentajeRecargo: number;
  importeCobrar: number;
}

export interface HonorarioProfesionalResumen {
  matricula: string;
  nombre: string;
  especialidad: string;
  totalHonorarios: number;
}

export interface TotalesArancelamientoResumen {
  honorariosPorProfesional: HonorarioProfesionalResumen[];
  totalHonorarios: number;
  totalGastos: number;
  totalMedicacion: number;
  subtotalGeneral: number;
  totalSinRedondear: number;
  totalACobrar: number;
  totalRecargo: number;
  diferenciaRedondeo: number;
  ajusteRedondeoEn: 'medicacion' | 'gastos' | 'honorarios' | '';
}

function round2(n: number): number {
  return Number((Number(n) || 0).toFixed(2));
}

/**
 * Calcula los totales del presupuesto redondeando el total final a entero (sin centavos)
 * y asignando la diferencia de redondeo a Medicación o, en su defecto, a Gastos Generales.
 */
export function calcularTotalesArancelamiento(items: ItemCobroArancelamiento[]): TotalesArancelamientoResumen {
  const validos = (items || []).filter((it) => it && it.descripcion && it.descripcion.trim() !== '');

  let honAcc = 0;
  let gasAcc = 0;
  let medAcc = 0;
  let subAcc = 0;
  let impAcc = 0;

  const mapaProfesionales = new Map<string, { matricula: string; nombre: string; especialidad: string; totalHonorarios: number }>();
  let honSinProfesionalAcc = 0;
  let hayProfesionalesAsignados = false;

  for (const it of validos) {
    const cant = Number(it.cantidad || 1);
    const factor = 1 + Number(it.porcentajeRecargo || 0) / 100;
    const honLinea = Number(it.honorarios || 0) * cant * factor;
    honAcc += honLinea;
    gasAcc += Number(it.gastos || 0) * cant * factor;
    medAcc += Number(it.medicacion || 0) * cant * factor;
    subAcc += Number(it.subtotal || 0);
    impAcc += Number(it.importeCobrar || 0);

    const mat = (it.profesionalMatricula || '').toString().trim();
    const nom = (it.profesionalNombre || '').toString().trim();
    const esp = (it.profesionalEspecialidad || '').toString().trim();

    if (mat || nom) {
      hayProfesionalesAsignados = true;
      const key = mat ? `mat:${mat.toLowerCase()}` : `nom:${nom.toLowerCase()}`;
      const existente = mapaProfesionales.get(key);
      if (existente) {
        existente.totalHonorarios += honLinea;
        if (!existente.especialidad && esp) existente.especialidad = esp;
        if (!existente.matricula && mat) existente.matricula = mat;
      } else {
        mapaProfesionales.set(key, {
          matricula: mat,
          nombre: nom || `Mat. ${mat}`,
          especialidad: esp,
          totalHonorarios: honLinea
        });
      }
    } else if (honLinea > 0) {
      honSinProfesionalAcc += honLinea;
    }
  }

  const honBase = round2(honAcc);
  const gasBase = round2(gasAcc);
  const medBase = round2(medAcc);
  const subtotalGeneral = round2(subAcc);
  const totalSinRedondear = round2(impAcc);
  const totalACobrar = Math.round(totalSinRedondear);
  const diferenciaRedondeo = round2(totalACobrar - round2(honBase + gasBase + medBase));

  let totalHonorarios = honBase;
  let totalGastos = gasBase;
  let totalMedicacion = medBase;
  let ajusteRedondeoEn: 'medicacion' | 'gastos' | 'honorarios' | '' = '';

  if (diferenciaRedondeo !== 0) {
    if (medBase > 0 && round2(medBase + diferenciaRedondeo) >= 0) {
      totalMedicacion = round2(medBase + diferenciaRedondeo);
      ajusteRedondeoEn = 'medicacion';
    } else if (gasBase > 0 && round2(gasBase + diferenciaRedondeo) >= 0) {
      totalGastos = round2(gasBase + diferenciaRedondeo);
      ajusteRedondeoEn = 'gastos';
    } else {
      totalHonorarios = round2(honBase + diferenciaRedondeo);
      ajusteRedondeoEn = 'honorarios';
    }
  }

  const honorariosPorProfesional: HonorarioProfesionalResumen[] = Array.from(mapaProfesionales.values())
    .map((p) => ({
      matricula: p.matricula,
      nombre: p.nombre,
      especialidad: p.especialidad,
      totalHonorarios: round2(p.totalHonorarios)
    }))
    .filter((p) => p.totalHonorarios > 0);

  if (hayProfesionalesAsignados && round2(honSinProfesionalAcc) > 0) {
    honorariosPorProfesional.push({
      matricula: '',
      nombre: 'Otros honorarios (sin asignar)',
      especialidad: '',
      totalHonorarios: round2(honSinProfesionalAcc)
    });
  }

  // Conciliar posibles diferencias de centavos o ajuste por redondeo cuando hubo ajuste en honorarios
  if (honorariosPorProfesional.length > 0) {
    const sumaGrupos = round2(honorariosPorProfesional.reduce((acc, g) => acc + g.totalHonorarios, 0));
    const deltaGrupos = round2(totalHonorarios - sumaGrupos);
    if (deltaGrupos !== 0) {
      const ultimo = honorariosPorProfesional[honorariosPorProfesional.length - 1];
      if (round2(ultimo.totalHonorarios + deltaGrupos) >= 0) {
        ultimo.totalHonorarios = round2(ultimo.totalHonorarios + deltaGrupos);
      }
    }
  }

  const totalRecargo = round2(totalACobrar - subtotalGeneral);

  return {
    honorariosPorProfesional,
    totalHonorarios,
    totalGastos,
    totalMedicacion,
    subtotalGeneral,
    totalSinRedondear,
    totalACobrar,
    totalRecargo,
    diferenciaRedondeo,
    ajusteRedondeoEn
  };
}

export interface ComprobanteArancelamiento {
  _id?: string;
  numeroComprobante?: string;
  tipoDocumento: string;
  fecha: string | Date;
  paciente: string;
  dni: number | string;
  referencia?: string;
  profesionalMatricula?: string;
  profesionalNombre?: string;
  profesionalEspecialidad?: string;
  tipoPaciente: string;
  porcentajeRecargo: number;
  observaciones?: string;
  items: ItemCobroArancelamiento[];
  honorariosPorProfesional?: HonorarioProfesionalResumen[];
  totalHonorarios?: number;
  totalGastos?: number;
  totalMedicacion?: number;
  subtotalGeneral: number;
  totalRecargo: number;
  totalACobrar: number;
  totalSinRedondear?: number;
  diferenciaRedondeo?: number;
  ajusteRedondeoEn?: string;
  usuarioEmisor?: string;
  createdAt?: string | Date;
}
