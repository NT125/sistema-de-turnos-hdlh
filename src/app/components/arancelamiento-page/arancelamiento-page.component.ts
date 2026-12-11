import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AdminNavComponent } from '../admin-page/admin-nav/admin-nav.component';
import { ArancelamientoService } from '../../services/arancelamiento.service';
import { LoginService } from '../../services/login.service';
import {
  ARANCEL_TIPOS_DATA,
  calcularTotalesArancelamiento,
  ComprobanteArancelamiento,
  HonorarioProfesionalResumen,
  ItemCobroArancelamiento,
  ObraSocialArancel,
  PrestacionItem,
  ProfesionalStaff,
  TotalesArancelamientoResumen
} from '../../models/arancelamiento';
import { PROFESIONALES_STAFF_DATA } from '../../data/profesionales.data';
import { OBRAS_SOCIALES_ARANCEL_DATA } from '../../data/obrasSocialesArancel.data';

@Component({
  selector: 'app-arancelamiento-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AdminNavComponent],
  templateUrl: './arancelamiento-page.component.html',
  styleUrl: './arancelamiento-page.component.css'
})
export class ArancelamientoPageComponent implements OnInit {
  // Datos de cabecera
  tipoDocumento: string = 'Presupuesto';
  fecha: string = '';
  paciente: string = '';
  dni: string = '';
  referencia: string = '';
  profesionalMatricula: string = '';
  profesionalNombre: string = '';
  profesionalEspecialidad: string = '';
  profesionalNoEncontrado: boolean = false;
  tipoPaciente: string = 'Paciente Particular';
  porcentajeRecargo: number = 0;
  observaciones: string = '';
  numeroComprobanteActual: string = '';

  // Staff de profesionales y obras sociales
  profesionalesStaff: ProfesionalStaff[] = PROFESIONALES_STAFF_DATA;
  obrasSocialesArancel: ObraSocialArancel[] = OBRAS_SOCIALES_ARANCEL_DATA;
  observacionObraSocial: string = '';

  // Opciones de arancelamiento
  tiposPaciente = ARANCEL_TIPOS_DATA;

  // Catálogo del nomenclador
  nomencladorCatalogo: PrestacionItem[] = [];
  filtroCatalogo: string = '';
  paginaCatalogo: number = 1;
  readonly tamanioPaginaCatalogo: number = 50;

  // Autocomplete por fila (prácticas y profesionales)
  filaActivaSugerencias: number | null = null;
  sugerenciasFila: PrestacionItem[] = [];
  filaActivaProfesional: number | null = null;
  sugerenciasProfFila: ProfesionalStaff[] = [];

  // Ítems de la grilla de facturación/presupuesto
  items: ItemCobroArancelamiento[] = [];

  // Estado UI
  cargandoNomenclador: boolean = false;
  guardando: boolean = false;
  buscandoPaciente: boolean = false;
  mostrarHistorial: boolean = false;
  mostrarCatalogoModal: boolean = false;

  // Historial
  comprobantesHistorial: ComprobanteArancelamiento[] = [];
  filtroHistorial: string = '';
  fechaFiltroHistorial: string = '';
  tipoDocFiltroHistorial: string = '';

  // Vista activa
  vistaActual: 'inicio' | 'facturador' | 'nomenclador' | 'profesionales' = 'inicio';

  // Informes de prácticas más solicitadas
  prestacionesMasSolicitadas: any[] = [];
  fechaInicioSolicitadas: string = '';
  fechaFinSolicitadas: string = '';
  cargandoSolicitadas: boolean = false;

  // Modal eliminar comprobante con contraseña
  mostrarModalEliminar: boolean = false;
  comprobanteAEliminar: ComprobanteArancelamiento | null = null;
  passwordEliminar: string = '';
  mostrarPassEliminar: boolean = false;
  eliminandoComprobante: boolean = false;

  // Gestión del nomenclador
  filtroGestionNom: string = '';
  paginaGestion: number = 1;
  readonly tamanioPaginaGestion: number = 50;
  mostrarModalPrestacion: boolean = false;
  modoEdicionPrestacion: boolean = false;
  guardandoPrestacion: boolean = false;
    prestacionSeleccionada: PrestacionItem = {
    item: 1,
    codigo: '',
    descripcion: '',
    honorarios: 0,
    gastos: 0,
    medicacion: 0,
    total: 0,
    activo: true
  };

  // Gestión de profesionales
  filtroGestionProf: string = '';
  mostrarModalProf: boolean = false;
  modoEdicionProf: boolean = false;
  guardandoProf: boolean = false;
  profSeleccionado: ProfesionalStaff = {
    matricula: '',
    nombre: '',
    especialidad: '',
    subespecialidad: '',
    dedicacion: '',
    tipoAtencion: '',
    vigenciaEspecialidad: '',
    activo: true
  };

  constructor(
    public _arancelamientoService: ArancelamientoService,
    public _loginService: LoginService,
    private toastr: ToastrService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const hoy = new Date();
    this.fecha = hoy.toISOString().split('T')[0];
    this.fechaFiltroHistorial = this.fecha;

    this.route.queryParams.subscribe((params) => {
      const vista = params['vista'];
      if (vista === 'facturador' || vista === 'nomenclador' || vista === 'profesionales' || vista === 'inicio') {
        this.vistaActual = vista;
      }
    });

    this.actualizarPorcentajeTipoPaciente();
    this.cargarNomenclador();
    this.cargarProfesionales();
    this.cargarObrasSocialesArancel();
    this.cargarPrestacionesMasSolicitadas();
    this.agregarItem();
  }

  cargarProfesionales(): void {
    this._arancelamientoService.getProfesionales().subscribe({
      next: (data) => {
        if (data && data.length > 0) {
          this.profesionalesStaff = data;
        }
      },
      error: () => {
        this.profesionalesStaff = PROFESIONALES_STAFF_DATA;
      }
    });
  }

  cargarObrasSocialesArancel(): void {
    this._arancelamientoService.getObrasSocialesArancel().subscribe({
      next: (data) => {
        if (data && data.length > 0) {
          this.obrasSocialesArancel = data;
        }
      },
      error: () => {
        this.obrasSocialesArancel = OBRAS_SOCIALES_ARANCEL_DATA;
      }
    });
  }

  onReferenciaChange(valor: string): void {
    const q = (valor || '').toString().trim().toLowerCase();
    if (!q) {
      this.observacionObraSocial = '';
      return;
    }
    const os = this.obrasSocialesArancel.find(
      (o) => o.nombre.trim().toLowerCase() === q
    );
    this.observacionObraSocial = os ? os.observacion : '';
  }

  private formatearEspecialidadProf(prof: ProfesionalStaff): string {
    return prof.subespecialidad
      ? `${prof.especialidad} (${prof.subespecialidad})`
      : prof.especialidad;
  }

  onMatriculaChange(valor: string): void {
    const mat = (valor || '').toString().trim();
    if (!mat) {
      this.profesionalNombre = '';
      this.profesionalEspecialidad = '';
      this.profesionalNoEncontrado = false;
      return;
    }
    const encontrado = this.profesionalesStaff.find(
      (p) => `${p.matricula}`.trim().toLowerCase() === mat.toLowerCase()
    );
    if (encontrado) {
      this.profesionalNombre = encontrado.nombre;
      this.profesionalEspecialidad = this.formatearEspecialidadProf(encontrado);
      this.profesionalNoEncontrado = false;
    } else {
      this.profesionalNombre = '';
      this.profesionalEspecialidad = '';
      this.profesionalNoEncontrado = true;
    }
  }

  buscarProfesionalPorMatricula(): void {
    const mat = (this.profesionalMatricula || '').toString().trim();
    if (!mat) {
      this.toastr.warning('Ingrese un número de matrícula');
      return;
    }
    const encontrado = this.profesionalesStaff.find(
      (p) => `${p.matricula}`.trim().toLowerCase() === mat.toLowerCase()
    );
    if (encontrado) {
      this.profesionalMatricula = `${encontrado.matricula}`;
      this.profesionalNombre = encontrado.nombre;
      this.profesionalEspecialidad = this.formatearEspecialidadProf(encontrado);
      this.profesionalNoEncontrado = false;
      this.toastr.success(`Profesional: ${encontrado.nombre} (${this.profesionalEspecialidad})`);
    } else {
      this.profesionalNoEncontrado = true;
      this.toastr.info('No se encontró esa matrícula en el staff. Puede ingresar el profesional manualmente.');
    }
  }

  cargarNomenclador(): void {
    this.cargandoNomenclador = true;
    this._arancelamientoService.getNomenclador().subscribe({
      next: (data) => {
        this.nomencladorCatalogo = data || [];
        this.cargandoNomenclador = false;
      },
      error: (err) => {
        console.error('Error al cargar nomenclador:', err);
        this.cargandoNomenclador = false;
        this.toastr.error('No se pudo cargar el nomenclador desde el servidor');
      }
    });
  }

  onTipoPacienteChange(): void {
    this.actualizarPorcentajeTipoPaciente();
    this.recalcularTodasLasFilas();
  }

  seleccionarTipoPaciente(nombre: string): void {
    this.tipoPaciente = nombre;
    this.onTipoPacienteChange();
  }

  actualizarPorcentajeTipoPaciente(): void {
    const encontrado = this.tiposPaciente.find(t => t.nombre === this.tipoPaciente);
    if (encontrado) {
      this.porcentajeRecargo = encontrado.porcentajeRecargo;
    } else if (this.tipoPaciente === 'Paciente Extranjero') {
      this.porcentajeRecargo = 50;
    } else if (this.tipoPaciente === 'Paciente Medicina Laboral') {
      this.porcentajeRecargo = 20;
    } else {
      this.porcentajeRecargo = 0;
    }
  }

  agregarItem(): void {
    const nuevoNumero = this.items.length + 1;
    this.items.push({
      item: nuevoNumero,
      codigo: '',
      descripcion: '',
      profesionalMatricula: '',
      profesionalNombre: '',
      profesionalEspecialidad: '',
      honorarios: 0,
      gastos: 0,
      medicacion: 0,
      cantidad: 1,
      precioUnitario: 0,
      subtotal: 0,
      porcentajeRecargo: this.porcentajeRecargo,
      importeCobrar: 0
    });
  }

  eliminarItem(index: number): void {
    if (this.items.length === 1) {
      this.items[0] = {
        item: 1,
        codigo: '',
        descripcion: '',
        profesionalMatricula: '',
        profesionalNombre: '',
        profesionalEspecialidad: '',
        honorarios: 0,
        gastos: 0,
        medicacion: 0,
        cantidad: 1,
        precioUnitario: 0,
        subtotal: 0,
        porcentajeRecargo: this.porcentajeRecargo,
        importeCobrar: 0
      };
      return;
    }
    this.items.splice(index, 1);
    this.items.forEach((it, idx) => (it.item = idx + 1));
  }

  // Autocompletado y búsqueda rápida de Profesional por ítem (matrícula, nombre o especialidad)
  onBuscarProfesionalFila(index: number, valor: string): void {
    const fila = this.items[index];
    const qRaw = (valor || '').toString();
    const q = qRaw.trim().toLowerCase();

    if (!q) {
      fila.profesionalMatricula = '';
      fila.profesionalEspecialidad = '';
      this.sugerenciasProfFila = [];
      this.filaActivaProfesional = null;
      return;
    }

    // Si cambió el texto respecto a la matrícula previamente resuelta, limpiar metadatos viejos hasta confirmar
    const coincideExactoNombre = this.profesionalesStaff.find(
      (p) => p.nombre.trim().toLowerCase() === q
    );
    if (coincideExactoNombre) {
      fila.profesionalMatricula = `${coincideExactoNombre.matricula || ''}`.trim();
      fila.profesionalEspecialidad = this.formatearEspecialidadProf(coincideExactoNombre);
    } else {
      const coincideMatExacta = this.profesionalesStaff.find(
        (p) => `${p.matricula || ''}`.trim().toLowerCase() === q
      );
      if (coincideMatExacta) {
        fila.profesionalMatricula = `${coincideMatExacta.matricula || ''}`.trim();
        fila.profesionalEspecialidad = this.formatearEspecialidadProf(coincideMatExacta);
      } else {
        fila.profesionalMatricula = '';
        fila.profesionalEspecialidad = '';
      }
    }

    this.filaActivaProfesional = index;
    const matches: ProfesionalStaff[] = [];
    for (let i = 0; i < this.profesionalesStaff.length; i++) {
      const p = this.profesionalesStaff[i];
      if (
        `${p.matricula || ''}`.toLowerCase().includes(q) ||
        (p.nombre && p.nombre.toLowerCase().includes(q)) ||
        (p.especialidad && p.especialidad.toLowerCase().includes(q)) ||
        (p.subespecialidad && p.subespecialidad.toLowerCase().includes(q))
      ) {
        matches.push(p);
        if (matches.length >= 20) break;
      }
    }
    this.sugerenciasProfFila = matches;
  }

  onFocusProfesionalFila(index: number): void {
    const fila = this.items[index];
    const q = (fila.profesionalNombre || fila.profesionalMatricula || '').trim();
    if (q.length > 0) {
      this.onBuscarProfesionalFila(index, q);
    } else {
      this.filaActivaProfesional = index;
      this.sugerenciasProfFila = this.profesionalesStaff.slice(0, 20);
    }
  }

  onConfirmarProfesionalFila(index: number): void {
    const fila = this.items[index];
    const q = (fila.profesionalNombre || '').toString().trim().toLowerCase();
    if (!q) return;

    const porMatricula = this.profesionalesStaff.find(
      (p) => `${p.matricula || ''}`.trim().toLowerCase() === q
    );
    if (porMatricula) {
      this.seleccionarProfesionalFila(index, porMatricula);
      return;
    }

    const porNombre = this.profesionalesStaff.find(
      (p) => p.nombre.trim().toLowerCase() === q
    );
    if (porNombre) {
      this.seleccionarProfesionalFila(index, porNombre);
      return;
    }

    this.filaActivaProfesional = null;
  }

  cerrarSugerenciasProfConDelay(index: number): void {
    setTimeout(() => {
      if (this.filaActivaProfesional === index) {
        this.onConfirmarProfesionalFila(index);
        this.filaActivaProfesional = null;
      }
    }, 180);
  }

  seleccionarProfesionalFila(index: number, prof: ProfesionalStaff): void {
    const fila = this.items[index];
    fila.profesionalMatricula = `${prof.matricula || ''}`.trim();
    fila.profesionalNombre = prof.nombre;
    fila.profesionalEspecialidad = this.formatearEspecialidadProf(prof);
    this.filaActivaProfesional = null;
    this.sugerenciasProfFila = [];
  }

  limpiarProfesionalFila(index: number): void {
    const fila = this.items[index];
    fila.profesionalMatricula = '';
    fila.profesionalNombre = '';
    fila.profesionalEspecialidad = '';
    if (this.filaActivaProfesional === index) {
      this.filaActivaProfesional = null;
      this.sugerenciasProfFila = [];
    }
  }

  // Búsqueda inline rápida por código o descripción
  onBuscarPracticaFila(index: number, query: string): void {
    const q = (query || '').toLowerCase().trim();
    if (!q) {
      this.sugerenciasFila = [];
      this.filaActivaSugerencias = null;
      return;
    }
    this.filaActivaSugerencias = index;
    const matches: PrestacionItem[] = [];
    for (let i = 0; i < this.nomencladorCatalogo.length; i++) {
      const p = this.nomencladorCatalogo[i];
      if (
        (p.codigo && p.codigo.toLowerCase().includes(q)) ||
        (p.descripcion && p.descripcion.toLowerCase().includes(q))
      ) {
        matches.push(p);
        if (matches.length >= 25) break;
      }
    }
    this.sugerenciasFila = matches;
  }

  onFocusFila(index: number): void {
    const fila = this.items[index];
    const q = fila.descripcion || fila.codigo || '';
    if (q.trim().length > 0) {
      this.onBuscarPracticaFila(index, q);
    }
  }

  cerrarSugerenciasConDelay(): void {
    setTimeout(() => {
      this.filaActivaSugerencias = null;
    }, 180);
  }

  seleccionarSugerenciaFila(index: number, prestacion: PrestacionItem): void {
    const fila = this.items[index];
    fila.codigo = prestacion.codigo || 'S/C';
    fila.descripcion = prestacion.descripcion;
    fila.honorarios = Number(prestacion.honorarios || 0);
    fila.gastos = Number(prestacion.gastos || 0);
    fila.medicacion = Number(prestacion.medicacion || 0);
    fila.precioUnitario = Number(prestacion.total || 0);
    this.filaActivaSugerencias = null;
    this.sugerenciasFila = [];
    this.recalcularFila(index);
  }

  onCantidadChange(index: number): void {
    if (this.items[index].cantidad < 1 || !this.items[index].cantidad) {
      this.items[index].cantidad = 1;
    }
    this.recalcularFila(index);
  }

  onPrecioUnitarioChange(index: number): void {
    const fila = this.items[index];
    if (fila.precioUnitario < 0 || fila.precioUnitario === null || fila.precioUnitario === undefined) {
      fila.precioUnitario = 0;
    }
    const sumaBase = Number((Number(fila.honorarios || 0) + Number(fila.gastos || 0) + Number(fila.medicacion || 0)).toFixed(2));
    const nuevoPrecio = Number(fila.precioUnitario || 0);
    if (sumaBase > 0) {
      const ratio = nuevoPrecio / sumaBase;
      fila.honorarios = Number((Number(fila.honorarios || 0) * ratio).toFixed(2));
      fila.gastos = Number((Number(fila.gastos || 0) * ratio).toFixed(2));
      fila.medicacion = Number((nuevoPrecio - fila.honorarios - fila.gastos).toFixed(2));
      if (fila.medicacion < 0) fila.medicacion = 0;
    } else {
      fila.honorarios = nuevoPrecio;
      fila.gastos = 0;
      fila.medicacion = 0;
    }
    this.recalcularFila(index);
  }

  recalcularFila(index: number): void {
    const fila = this.items[index];
    fila.subtotal = Number((Number(fila.cantidad || 1) * Number(fila.precioUnitario || 0)).toFixed(2));
    fila.porcentajeRecargo = this.porcentajeRecargo;
    fila.importeCobrar = Number((fila.subtotal * (1 + fila.porcentajeRecargo / 100)).toFixed(2));
  }

  recalcularTodasLasFilas(): void {
    this.items.forEach((_, idx) => this.recalcularFila(idx));
  }

  agregarDesdeCatalogo(prestacion: PrestacionItem): void {
    const ultimaFila = this.items[this.items.length - 1];
    const importe = Number(((prestacion.total || 0) * (1 + this.porcentajeRecargo / 100)).toFixed(2));

    if (ultimaFila && !ultimaFila.descripcion) {
      ultimaFila.codigo = prestacion.codigo || 'S/C';
      ultimaFila.descripcion = prestacion.descripcion;
      ultimaFila.honorarios = Number(prestacion.honorarios || 0);
      ultimaFila.gastos = Number(prestacion.gastos || 0);
      ultimaFila.medicacion = Number(prestacion.medicacion || 0);
      ultimaFila.precioUnitario = Number(prestacion.total || 0);
      this.recalcularFila(this.items.length - 1);
    } else {
      this.items.push({
        item: this.items.length + 1,
        codigo: prestacion.codigo || 'S/C',
        descripcion: prestacion.descripcion,
        profesionalMatricula: '',
        profesionalNombre: '',
        profesionalEspecialidad: '',
        honorarios: Number(prestacion.honorarios || 0),
        gastos: Number(prestacion.gastos || 0),
        medicacion: Number(prestacion.medicacion || 0),
        cantidad: 1,
        precioUnitario: Number(prestacion.total || 0),
        subtotal: Number(prestacion.total || 0),
        porcentajeRecargo: this.porcentajeRecargo,
        importeCobrar: importe
      });
    }
    this.toastr.info(`Agregado: [${prestacion.codigo}] ${prestacion.descripcion}`);
  }

  // Totales
  get totalCantidadPracticas(): number {
    return this.items.reduce((acc, it) => acc + (it.descripcion ? Number(it.cantidad || 0) : 0), 0);
  }

  get resumenTotales(): TotalesArancelamientoResumen {
    return calcularTotalesArancelamiento(this.items);
  }

  get honorariosPorProfesional(): HonorarioProfesionalResumen[] {
    return this.resumenTotales.honorariosPorProfesional;
  }

  get totalHonorarios(): number {
    return this.resumenTotales.totalHonorarios;
  }

  get totalGastos(): number {
    return this.resumenTotales.totalGastos;
  }

  get totalMedicacion(): number {
    return this.resumenTotales.totalMedicacion;
  }

  get subtotalGeneral(): number {
    return this.resumenTotales.subtotalGeneral;
  }

  get totalRecargo(): number {
    return this.resumenTotales.totalRecargo;
  }

  get totalSinRedondear(): number {
    return this.resumenTotales.totalSinRedondear;
  }

  get totalACobrar(): number {
    return this.resumenTotales.totalACobrar;
  }

  get diferenciaRedondeo(): number {
    return this.resumenTotales.diferenciaRedondeo;
  }

  get ajusteRedondeoEn(): string {
    return this.resumenTotales.ajusteRedondeoEn;
  }

  get etiquetaAjusteRedondeo(): string {
    if (this.ajusteRedondeoEn === 'medicacion') return 'Medicación';
    if (this.ajusteRedondeoEn === 'gastos') return 'Gastos Generales';
    if (this.ajusteRedondeoEn === 'honorarios') return 'Honorarios';
    return '';
  }

  buscarPacientePorDni(): void {
    if (!this.dni || `${this.dni}`.trim() === '') {
      this.toastr.warning('Ingrese un número de DNI para buscar');
      return;
    }

    const dniLimpio = `${this.dni}`.trim().replace(/\D/g, '');
    if (!dniLimpio) {
      this.toastr.info('Si es pasaporte o documento extranjero, puede completar el nombre manualmente.');
      return;
    }

    this.buscandoPaciente = true;
    this._arancelamientoService.buscarPacientePorDni(dniLimpio).subscribe({
      next: (res) => {
        this.buscandoPaciente = false;
        let pac: any = null;
        if (Array.isArray(res) && res.length > 0) {
          pac = res[0];
        } else if (res && (res.nombre || res._id)) {
          pac = res;
        }

        if (pac && pac.nombre) {
          const nombreCompleto = pac.apellido ? `${pac.nombre} ${pac.apellido}` : pac.nombre;
          this.paciente = nombreCompleto;
          this.dni = dniLimpio;
          this.toastr.success(`Paciente encontrado: ${nombreCompleto}`);
        } else {
          this.toastr.info('No se encontró paciente registrado con ese DNI. Puede ingresarlo manualmente.');
        }
      },
      error: () => {
        this.buscandoPaciente = false;
        this.toastr.info('No se encontró paciente con ese DNI. Puede ingresarlo manualmente.');
      }
    });
  }

  guardarComprobante(): void {
    const itemsValidos = this.items.filter(it => it.descripcion && it.descripcion.trim() !== '');

    if (!this.paciente || this.paciente.trim() === '') {
      this.toastr.warning('Por favor ingrese el nombre del Paciente');
      return;
    }

    if (!this.dni || `${this.dni}`.trim() === '') {
      this.toastr.warning('Por favor ingrese el DNI / Documento del Paciente');
      return;
    }

    if (itemsValidos.length === 0) {
      this.toastr.warning('Debe cargar al menos una práctica o prestación');
      return;
    }

    const matriculasUnicas = Array.from(
      new Set(
        itemsValidos
          .map(it => (it.profesionalMatricula || '').toString().trim())
          .filter(Boolean)
      )
    );
    const nombresUnicos = Array.from(
      new Set(
        itemsValidos
          .map(it => (it.profesionalNombre || '').toString().trim())
          .filter(Boolean)
      )
    );
    const especialidadesUnicas = Array.from(
      new Set(
        itemsValidos
          .map(it => (it.profesionalEspecialidad || '').toString().trim())
          .filter(Boolean)
      )
    );

    const comprobante: ComprobanteArancelamiento = {
      tipoDocumento: this.tipoDocumento,
      fecha: this.fecha,
      paciente: this.paciente.trim(),
      dni: `${this.dni}`.trim(),
      referencia: this.referencia ? this.referencia.trim() : '',
      profesionalMatricula: matriculasUnicas.join(' / '),
      profesionalNombre: nombresUnicos.join(' / '),
      profesionalEspecialidad: especialidadesUnicas.join(' / '),
      tipoPaciente: this.tipoPaciente,
      porcentajeRecargo: this.porcentajeRecargo,
      observaciones: this.observaciones ? this.observaciones.trim() : '',
      items: itemsValidos,
      honorariosPorProfesional: this.honorariosPorProfesional,
      totalHonorarios: this.totalHonorarios,
      totalGastos: this.totalGastos,
      totalMedicacion: this.totalMedicacion,
      subtotalGeneral: this.subtotalGeneral,
      totalRecargo: this.totalRecargo,
      totalACobrar: this.totalACobrar,
      totalSinRedondear: this.totalSinRedondear,
      diferenciaRedondeo: this.diferenciaRedondeo,
      ajusteRedondeoEn: this.ajusteRedondeoEn,
      usuarioEmisor: this._loginService.userLogged() || 'Arancelamiento'
    };

    this.guardando = true;
    this._arancelamientoService.guardarComprobante(comprobante).subscribe({
      next: (res) => {
        this.guardando = false;
        this.toastr.success(`${this.tipoDocumento} guardado exitosamente`);
        if (res.comprobante && res.comprobante.numeroComprobante) {
          this.numeroComprobanteActual = res.comprobante.numeroComprobante;
        }
        this.cargarPrestacionesMasSolicitadas();
      },
      error: (err) => {
        this.guardando = false;
        console.error('Error al guardar comprobante:', err);
        const errorMsg = err?.error?.msg || err?.error?.error || err?.message || 'Error al guardar el comprobante';
        this.toastr.error(errorMsg);
      }
    });
  }

  imprimirComprobante(): void {
    const itemsValidos = this.items.filter(it => it.descripcion && it.descripcion.trim() !== '');
    if (itemsValidos.length === 0) {
      this.toastr.warning('Cargue al menos una práctica para imprimir');
      return;
    }
    window.print();
  }

  nuevoComprobante(): void {
    if (confirm('¿Desea iniciar un nuevo presupuesto / comprobante en blanco?')) {
      this.nuevoComprobanteSilencioso();
      this.toastr.info('Nuevo formulario en blanco iniciado');
    }
  }

  nuevoComprobanteSilencioso(): void {
    this.tipoDocumento = 'Presupuesto';
    this.paciente = '';
    this.dni = '';
    this.referencia = '';
    this.observacionObraSocial = '';
    this.profesionalMatricula = '';
    this.profesionalNombre = '';
    this.profesionalEspecialidad = '';
    this.profesionalNoEncontrado = false;
    this.tipoPaciente = 'Paciente Particular';
    this.observaciones = '';
    this.numeroComprobanteActual = '';
    const hoy = new Date();
    this.fecha = hoy.toISOString().split('T')[0];
    this.actualizarPorcentajeTipoPaciente();
    this.items = [];
    this.agregarItem();
  }

  // Historial
  toggleHistorial(): void {
    this.mostrarHistorial = !this.mostrarHistorial;
    if (this.mostrarHistorial) {
      this.cargarHistorial();
    }
  }

  cargarHistorial(): void {
    this._arancelamientoService
      .getComprobantes(this.filtroHistorial, this.fechaFiltroHistorial, this.tipoDocFiltroHistorial)
      .subscribe({
        next: (data) => {
          this.comprobantesHistorial = data || [];
        },
        error: (err) => {
          console.error(err);
          this.toastr.error('No se pudo cargar el historial');
        }
      });
  }

  cargarComprobanteEnPantalla(c: ComprobanteArancelamiento): void {
    this.tipoDocumento = c.tipoDocumento || 'Presupuesto';
    this.paciente = c.paciente;
    this.dni = `${c.dni}`;
    this.referencia = c.referencia || '';
    this.onReferenciaChange(this.referencia);
    this.profesionalMatricula = c.profesionalMatricula || '';
    this.profesionalNombre = c.profesionalNombre || '';
    this.profesionalEspecialidad = c.profesionalEspecialidad || '';
    this.profesionalNoEncontrado = false;
    this.tipoPaciente = c.tipoPaciente;
    this.porcentajeRecargo = c.porcentajeRecargo;
    this.observaciones = c.observaciones || '';
    this.numeroComprobanteActual = c.numeroComprobante || '';
    if (c.fecha) {
      this.fecha = new Date(c.fecha).toISOString().split('T')[0];
    }
    this.items = c.items.map((it, idx) => ({
      ...it,
      item: idx + 1,
      profesionalMatricula: it.profesionalMatricula || (c.profesionalMatricula && !it.profesionalNombre ? c.profesionalMatricula : ''),
      profesionalNombre: it.profesionalNombre || (c.profesionalNombre && Number(it.honorarios || 0) > 0 ? c.profesionalNombre : ''),
      profesionalEspecialidad: it.profesionalEspecialidad || (c.profesionalEspecialidad && !it.profesionalNombre && Number(it.honorarios || 0) > 0 ? c.profesionalEspecialidad : '')
    }));
    this.mostrarHistorial = false;
    this.vistaActual = 'facturador';
    this.toastr.info(`${this.tipoDocumento} ${c.numeroComprobante || ''} cargado en pantalla`);
  }

  // Modal Catálogo Nomenclador (con paginación)
  toggleCatalogoModal(): void {
    this.mostrarCatalogoModal = !this.mostrarCatalogoModal;
    if (this.mostrarCatalogoModal) {
      this.paginaCatalogo = 1;
    }
  }

  onFiltroCatalogoChange(): void {
    this.paginaCatalogo = 1;
  }

  get nomencladorFiltradoModal(): PrestacionItem[] {
    const q = (this.filtroCatalogo || '').toLowerCase().trim();
    if (!q) return this.nomencladorCatalogo;
    return this.nomencladorCatalogo.filter(p =>
      (p.codigo && p.codigo.toLowerCase().includes(q)) ||
      (p.descripcion && p.descripcion.toLowerCase().includes(q))
    );
  }

  get totalPaginasCatalogo(): number {
    return Math.max(1, Math.ceil(this.nomencladorFiltradoModal.length / this.tamanioPaginaCatalogo));
  }

  get nomencladorPaginadoModal(): PrestacionItem[] {
    const inicio = (this.paginaCatalogo - 1) * this.tamanioPaginaCatalogo;
    return this.nomencladorFiltradoModal.slice(inicio, inicio + this.tamanioPaginaCatalogo);
  }

  // Cambio de vista
  cambiarVista(vista: 'inicio' | 'facturador' | 'nomenclador' | 'profesionales'): void {
    this.vistaActual = vista;
    if (vista === 'nomenclador') {
      this.paginaGestion = 1;
      this.cargarNomenclador();
    }
    if (vista === 'profesionales') {
      this.cargarProfesionales();
    }
    if (vista === 'inicio') {
      this.cargarPrestacionesMasSolicitadas();
    }
  }

  // Informes
  cargarPrestacionesMasSolicitadas(): void {
    this.cargandoSolicitadas = true;
    this._arancelamientoService
      .getPrestacionesMasSolicitadas(this.fechaInicioSolicitadas, this.fechaFinSolicitadas)
      .subscribe({
        next: (data) => {
          this.prestacionesMasSolicitadas = data || [];
          this.cargandoSolicitadas = false;
        },
        error: (err) => {
          console.error('Error al cargar prácticas solicitadas:', err);
          this.cargandoSolicitadas = false;
        }
      });
  }

  reiniciarFiltroSolicitados(): void {
    this.fechaInicioSolicitadas = '';
    this.fechaFinSolicitadas = '';
    this.cargarPrestacionesMasSolicitadas();
  }

  get totalUnidadesSolicitadas(): number {
    return this.prestacionesMasSolicitadas.reduce((acc, m) => acc + (Number(m.totalCantidad) || 0), 0);
  }

  get totalRecaudadoSolicitados(): number {
    return this.prestacionesMasSolicitadas.reduce((acc, m) => acc + (Number(m.totalRecaudado) || 0), 0);
  }

  // Eliminación con contraseña
  solicitarEliminarComprobante(comp: ComprobanteArancelamiento, event?: MouseEvent): void {
    if (event) event.stopPropagation();
    this.comprobanteAEliminar = comp;
    this.passwordEliminar = '';
    this.mostrarPassEliminar = false;
    this.mostrarModalEliminar = true;
  }

  solicitarEliminarComprobanteActual(): void {
    if (!this.numeroComprobanteActual || this.numeroComprobanteActual === 'NUEVO') {
      this.toastr.info('No hay un comprobante guardado cargado en pantalla.');
      return;
    }
    const comp = this.comprobantesHistorial.find(c => c.numeroComprobante === this.numeroComprobanteActual);
    if (comp) {
      this.solicitarEliminarComprobante(comp);
    } else {
      this.toggleHistorial();
      this.toastr.info('Seleccione el comprobante que desea eliminar en el historial.');
    }
  }

  cerrarModalEliminar(): void {
    this.mostrarModalEliminar = false;
    this.comprobanteAEliminar = null;
    this.passwordEliminar = '';
    this.mostrarPassEliminar = false;
  }

  toggleMostrarPassEliminar(): void {
    this.mostrarPassEliminar = !this.mostrarPassEliminar;
  }

  confirmarEliminarComprobante(): void {
    if (!this.comprobanteAEliminar || !this.comprobanteAEliminar._id) {
      this.toastr.warning('Comprobante no válido');
      return;
    }
    if (!this.passwordEliminar || this.passwordEliminar.trim() === '') {
      this.toastr.warning('Por favor ingrese la contraseña de autorización');
      return;
    }

    this.eliminandoComprobante = true;
    this._arancelamientoService
      .eliminarComprobante(this.comprobanteAEliminar._id, this.passwordEliminar.trim())
      .subscribe({
        next: (res) => {
          this.eliminandoComprobante = false;
          this.toastr.success(res.msg || 'Comprobante eliminado con éxito');
          if (this.numeroComprobanteActual === this.comprobanteAEliminar?.numeroComprobante) {
            this.nuevoComprobanteSilencioso();
          }
          this.cerrarModalEliminar();
          this.cargarHistorial();
          this.cargarPrestacionesMasSolicitadas();
        },
        error: (err) => {
          this.eliminandoComprobante = false;
          console.error(err);
          this.toastr.error(err.error?.msg || 'Contraseña incorrecta. No se pudo eliminar.');
        }
      });
  }

  // Gestión del Nomenclador (con paginación)
  onFiltroGestionChange(): void {
    this.paginaGestion = 1;
  }

  get nomencladorGestionFiltrado(): PrestacionItem[] {
    const q = (this.filtroGestionNom || '').toLowerCase().trim();
    if (!q) return this.nomencladorCatalogo;
    return this.nomencladorCatalogo.filter(p =>
      (p.codigo && p.codigo.toLowerCase().includes(q)) ||
      (p.descripcion && p.descripcion.toLowerCase().includes(q))
    );
  }

  get totalPaginasGestion(): number {
    return Math.max(1, Math.ceil(this.nomencladorGestionFiltrado.length / this.tamanioPaginaGestion));
  }

  get nomencladorGestionPaginado(): PrestacionItem[] {
    const inicio = (this.paginaGestion - 1) * this.tamanioPaginaGestion;
    return this.nomencladorGestionFiltrado.slice(inicio, inicio + this.tamanioPaginaGestion);
  }

  abrirModalNuevaPrestacion(): void {
    this.modoEdicionPrestacion = false;
    const maxItem = this.nomencladorCatalogo.reduce((max, p) => {
      const num = Number(p.item);
      return !isNaN(num) && num > max ? num : max;
    }, 0);

    this.prestacionSeleccionada = {
      item: maxItem + 1,
      codigo: '',
      descripcion: '',
      honorarios: 0,
      gastos: 0,
      medicacion: 0,
      total: 0,
      activo: true
    };
    this.mostrarModalPrestacion = true;
  }

  abrirModalEditarPrestacion(p: PrestacionItem): void {
    this.modoEdicionPrestacion = true;
    this.prestacionSeleccionada = {
      _id: p._id,
      item: p.item,
      codigo: p.codigo,
      descripcion: p.descripcion,
      honorarios: Number(p.honorarios || 0),
      gastos: Number(p.gastos || 0),
      medicacion: Number(p.medicacion || 0),
      total: Number(p.total || 0),
      activo: true
    };
    this.mostrarModalPrestacion = true;
  }

  recalcularTotalModal(): void {
    const hon = Number(this.prestacionSeleccionada.honorarios || 0);
    const gas = Number(this.prestacionSeleccionada.gastos || 0);
    const med = Number(this.prestacionSeleccionada.medicacion || 0);
    this.prestacionSeleccionada.total = Number((hon + gas + med).toFixed(2));
  }

  cerrarModalPrestacion(): void {
    this.mostrarModalPrestacion = false;
  }

  guardarPrestacion(): void {
    if (!this.prestacionSeleccionada.descripcion || this.prestacionSeleccionada.descripcion.trim() === '') {
      this.toastr.warning('La descripción de la práctica es obligatoria');
      return;
    }
    if (this.prestacionSeleccionada.total === null || this.prestacionSeleccionada.total === undefined || this.prestacionSeleccionada.total < 0) {
      this.toastr.warning('Ingrese un total válido');
      return;
    }

    this.guardandoPrestacion = true;
    const payload = {
      item: Number(this.prestacionSeleccionada.item),
      codigo: (this.prestacionSeleccionada.codigo || 'S/C').trim(),
      descripcion: this.prestacionSeleccionada.descripcion.trim(),
      honorarios: Number(this.prestacionSeleccionada.honorarios || 0),
      gastos: Number(this.prestacionSeleccionada.gastos || 0),
      medicacion: Number(this.prestacionSeleccionada.medicacion || 0),
      total: Number(this.prestacionSeleccionada.total || 0),
      activo: true
    };

    if (this.modoEdicionPrestacion && this.prestacionSeleccionada._id) {
      this._arancelamientoService.actualizarPrestacion(this.prestacionSeleccionada._id, payload).subscribe({
        next: () => {
          this.guardandoPrestacion = false;
          this.toastr.success('Práctica y aranceles actualizados con éxito');
          this.cerrarModalPrestacion();
          this.cargarNomenclador();
        },
        error: (err) => {
          this.guardandoPrestacion = false;
          console.error(err);
          this.toastr.error('Error al actualizar práctica');
        }
      });
    } else {
      this._arancelamientoService.crearPrestacion(payload).subscribe({
        next: () => {
          this.guardandoPrestacion = false;
          this.toastr.success('Nueva práctica agregada al nomenclador');
          this.cerrarModalPrestacion();
          this.cargarNomenclador();
        },
        error: (err) => {
          this.guardandoPrestacion = false;
          console.error(err);
          this.toastr.error('Error al agregar práctica');
        }
      });
    }
  }

  eliminarPrestacion(p: PrestacionItem): void {
    if (!p._id) {
      this.toastr.warning('No se puede eliminar una práctica sin ID');
      return;
    }
    if (confirm(`¿Está seguro de eliminar "${p.codigo} - ${p.descripcion}" del nomenclador?`)) {
      this._arancelamientoService.eliminarPrestacion(p._id).subscribe({
        next: () => {
          this.toastr.success('Práctica eliminada del nomenclador');
          this.cargarNomenclador();
        },
        error: (err) => {
          console.error(err);
          this.toastr.error('Error al eliminar práctica');
        }
      });
    }
  }

  // Gestión de Profesionales (Staff y Matrículas)
  get profesionalesGestionFiltrados(): ProfesionalStaff[] {
    const q = (this.filtroGestionProf || '').toLowerCase().trim();
    if (!q) return this.profesionalesStaff;
    return this.profesionalesStaff.filter((p) =>
      `${p.matricula || ''}`.toLowerCase().includes(q) ||
      (p.nombre && p.nombre.toLowerCase().includes(q)) ||
      (p.especialidad && p.especialidad.toLowerCase().includes(q)) ||
      (p.subespecialidad && p.subespecialidad.toLowerCase().includes(q))
    );
  }

  abrirModalNuevoProf(): void {
    this.modoEdicionProf = false;
    this.profSeleccionado = {
      matricula: '',
      nombre: '',
      especialidad: '',
      subespecialidad: '',
      dedicacion: '',
      tipoAtencion: '',
      vigenciaEspecialidad: '',
      activo: true
    };
    this.mostrarModalProf = true;
  }

  abrirModalEditarProf(prof: ProfesionalStaff): void {
    this.modoEdicionProf = true;
    this.profSeleccionado = {
      _id: prof._id,
      matricula: `${prof.matricula || ''}`,
      nombre: prof.nombre || '',
      especialidad: prof.especialidad || '',
      subespecialidad: prof.subespecialidad || '',
      dedicacion: prof.dedicacion || '',
      tipoAtencion: prof.tipoAtencion || '',
      vigenciaEspecialidad: prof.vigenciaEspecialidad || '',
      activo: true
    };
    this.mostrarModalProf = true;
  }

  cerrarModalProf(): void {
    this.mostrarModalProf = false;
  }

  guardarProfesional(): void {
    const mat = `${this.profSeleccionado.matricula ?? ''}`.trim();
    const nom = (this.profSeleccionado.nombre || '').trim();
    const esp = (this.profSeleccionado.especialidad || '').trim();

    if (!mat || !nom || !esp) {
      this.toastr.warning('Matrícula, nombre completo y especialidad son obligatorios');
      return;
    }

    const payload: Partial<ProfesionalStaff> = {
      matricula: mat,
      nombre: nom,
      especialidad: esp,
      subespecialidad: (this.profSeleccionado.subespecialidad || '').trim(),
      dedicacion: (this.profSeleccionado.dedicacion || '').trim(),
      tipoAtencion: (this.profSeleccionado.tipoAtencion || '').trim(),
      vigenciaEspecialidad: (this.profSeleccionado.vigenciaEspecialidad || '').trim(),
      activo: true
    };

    this.guardandoProf = true;
    if (this.modoEdicionProf && this.profSeleccionado._id) {
      this._arancelamientoService.actualizarProfesional(this.profSeleccionado._id, payload).subscribe({
        next: () => {
          this.guardandoProf = false;
          this.toastr.success('Profesional actualizado con éxito');
          this.cerrarModalProf();
          this.cargarProfesionales();
        },
        error: (err) => {
          this.guardandoProf = false;
          console.error(err);
          this.toastr.error(err?.error?.msg || 'Error al actualizar profesional');
        }
      });
    } else {
      this._arancelamientoService.crearProfesional(payload).subscribe({
        next: () => {
          this.guardandoProf = false;
          this.toastr.success('Profesional agregado al padrón');
          this.cerrarModalProf();
          this.cargarProfesionales();
        },
        error: (err) => {
          this.guardandoProf = false;
          console.error(err);
          this.toastr.error(err?.error?.msg || 'Error al agregar profesional');
        }
      });
    }
  }

  eliminarProfesional(prof: ProfesionalStaff): void {
    if (!prof._id) {
      this.toastr.warning('Recargue la vista desde el servidor para obtener el ID del profesional');
      return;
    }
    if (confirm(`¿Está seguro de eliminar a "${prof.nombre}" (Mat. ${prof.matricula}) del padrón?`)) {
      this._arancelamientoService.eliminarProfesional(prof._id).subscribe({
        next: () => {
          this.toastr.success('Profesional eliminado de la base de datos');
          this.cargarProfesionales();
        },
        error: (err) => {
          console.error(err);
          this.toastr.error('Error al eliminar profesional');
        }
      });
    }
  }
}
