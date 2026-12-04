import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { PacienteService } from '../../../services/paciente.service';
import { ToastrService } from 'ngx-toastr';
import { AdminNavComponent } from '../admin-nav/admin-nav.component';
import { LoginService } from '../../../services/login.service';

@Component({
  selector: 'app-usuario-form',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule, FormsModule, AdminNavComponent],
  templateUrl: './usuario-form.component.html',
  styleUrl: './usuario-form.component.css'
})
export class UsuarioFormComponent implements OnInit {
  usuarioForm: FormGroup;
  id: string | null;
  nuevaPassword: string = '';
  confirmarPassword: string = '';
  mostrarPass: boolean = false;
  guardando: boolean = false;

  readonly maxRolesAdicionales = 3;
  readonly rolesDisponibles = [
    { value: 'paciente', label: 'Paciente' },
    { value: 'admin', label: 'Administrador' },
    { value: 'secretaria', label: 'Secretaría' },
    { value: 'recetario', label: 'Recetario / Farmacia' },
    { value: 'arancelamiento', label: 'Arancelamiento / Facturador' },
    { value: 'terminal', label: 'Terminal' }
  ];
  rolesAdicionales: string[] = [];

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private toastr: ToastrService,
    private aRouter: ActivatedRoute,
    private pacienteService: PacienteService,
    public loginService: LoginService
  ) {
    this.usuarioForm = this.fb.group({
      dni: [{value: '', disabled: true}],
      nombre: ['', Validators.required],
      telefono: [''],
      email: [''],
      rol: ['paciente', Validators.required],
      strikes: [0]
    });
    this.id = this.aRouter.snapshot.paramMap.get('id');
  }

  ngOnInit(): void {
    if (this.id) {
      this.pacienteService.getPaciente(this.id).subscribe({
        next: (data: any) => {
          const principal = (data.rol || 'paciente').toString().trim();
          this.usuarioForm.patchValue({
            dni: data.dni,
            nombre: data.nombre || '',
            telefono: data.telefono ?? '',
            email: data.email ?? '',
            rol: principal,
            strikes: data.strikes ?? 0
          });
          const adicionales = Array.isArray(data.rolesAdicionales) ? data.rolesAdicionales : [];
          this.rolesAdicionales = Array.from(new Set(adicionales))
            .filter((r): r is string => typeof r === 'string' && r !== principal)
            .slice(0, this.maxRolesAdicionales);
        },
        error: (err: any) => {
          console.error(err);
          this.toastr.error('No se pudieron cargar los datos del usuario');
        }
      });
    }
  }

  onRolPrincipalChange(): void {
    const principal = this.usuarioForm.get('rol')?.value;
    this.rolesAdicionales = this.rolesAdicionales.filter((r) => r !== principal);
  }

  isRolPrincipal(rolValue: string): boolean {
    return this.usuarioForm.get('rol')?.value === rolValue;
  }

  isRolAdicionalSeleccionado(rolValue: string): boolean {
    return this.rolesAdicionales.includes(rolValue);
  }

  isRolAdicionalDeshabilitado(rolValue: string): boolean {
    if (this.isRolPrincipal(rolValue)) return true;
    return !this.isRolAdicionalSeleccionado(rolValue) && this.rolesAdicionales.length >= this.maxRolesAdicionales;
  }

  toggleRolAdicional(rolValue: string, checked: boolean): void {
    if (this.isRolPrincipal(rolValue)) return;

    if (checked) {
      if (this.rolesAdicionales.includes(rolValue)) return;
      if (this.rolesAdicionales.length >= this.maxRolesAdicionales) {
        this.toastr.warning(`Solo puede asignar hasta ${this.maxRolesAdicionales} roles adicionales`);
        return;
      }
      this.rolesAdicionales = [...this.rolesAdicionales, rolValue];
    } else {
      this.rolesAdicionales = this.rolesAdicionales.filter((r) => r !== rolValue);
    }
  }

  isRolEspecial(): boolean {
    const rolesEspeciales = ['admin', 'secretaria', 'recetario', 'terminal', 'arancelamiento'];
    const rolPrincipal = this.usuarioForm.get('rol')?.value;
    const todos = [rolPrincipal, ...this.rolesAdicionales];
    return todos.some((r) => rolesEspeciales.includes(r));
  }

  toggleMostrarPass(): void {
    this.mostrarPass = !this.mostrarPass;
  }

  actualizarUsuario() {
    if (!this.id) {
      this.toastr.error('No se encontró el ID del usuario');
      return;
    }

    if (this.usuarioForm.invalid) {
      this.usuarioForm.markAllAsTouched();
      this.toastr.warning('Complete los campos obligatorios (Nombre y Rol)');
      return;
    }

    const dataUpdate: any = {
      _id: this.id,
      nombre: (this.usuarioForm.get('nombre')?.value || '').toString().trim(),
      telefono: (this.usuarioForm.get('telefono')?.value ?? '').toString().trim(),
      email: (this.usuarioForm.get('email')?.value ?? '').toString().trim(),
      strikes: Number(this.usuarioForm.get('strikes')?.value ?? 0)
    };

    if (this.loginService.hasRole('admin')) {
      dataUpdate.rol = this.usuarioForm.get('rol')?.value;
      dataUpdate.rolesAdicionales = [...this.rolesAdicionales];
    }

    // Si tiene algún rol especial y se ingresó una nueva contraseña desde admin
    if (this.loginService.hasRole('admin') && this.isRolEspecial() && this.nuevaPassword.trim() !== '') {
      if (this.nuevaPassword !== this.confirmarPassword) {
        this.toastr.error('Las contraseñas no coinciden');
        return;
      }
      if (this.nuevaPassword.trim().length < 4) {
        this.toastr.warning('La contraseña debe tener al menos 4 caracteres');
        return;
      }
      dataUpdate.passw = this.nuevaPassword.trim();
    }

    this.guardando = true;
    this.pacienteService.putPaciente(dataUpdate).subscribe({
      next: (res: any) => {
        this.guardando = false;
        if (res && res.status === '0') {
          this.toastr.error(res.msg || 'No se pudieron guardar los cambios');
          return;
        }
        this.toastr.success('Usuario actualizado exitosamente');
        this.router.navigate(['/usuario-list']);
      },
      error: (err: any) => {
        this.guardando = false;
        console.error(err);
        this.toastr.error(err?.error?.msg || 'Error al actualizar');
      }
    });
  }

  cambiarSoloPassword(): void {
    if (!this.id) return;
    if (!this.nuevaPassword || this.nuevaPassword.trim() === '') {
      this.toastr.warning('Por favor ingrese una nueva contraseña');
      return;
    }
    if (this.nuevaPassword !== this.confirmarPassword) {
      this.toastr.error('Las contraseñas no coinciden');
      return;
    }
    if (this.nuevaPassword.trim().length < 4) {
      this.toastr.warning('La contraseña debe tener al menos 4 caracteres');
      return;
    }

    this.pacienteService.cambiarPasswordAdmin(this.id, this.nuevaPassword.trim()).subscribe({
      next: (res: any) => {
        this.toastr.success(res.msg || 'Contraseña actualizada exitosamente');
        this.nuevaPassword = '';
        this.confirmarPassword = '';
      },
      error: (err: any) => {
        console.error(err);
        this.toastr.error(err.error?.msg || 'Error al cambiar contraseña');
      }
    });
  }
}
