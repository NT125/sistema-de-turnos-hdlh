import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { baseUrl } from '../../environments/environment';

export interface PanelModuloLink {
  rol: string;
  label: string;
  route: string;
}

const PANEL_LINKS: PanelModuloLink[] = [
  { rol: 'admin', label: 'Administración', route: '/admin' },
  { rol: 'secretaria', label: 'Secretaría', route: '/secretaria' },
  { rol: 'recetario', label: 'Recetario', route: '/recetario' },
  { rol: 'arancelamiento', label: 'Arancelamiento', route: '/arancelamiento' },
  { rol: 'terminal', label: 'Terminal', route: '/terminal' }
];

@Injectable({
  providedIn: 'root'
})
export class LoginService {
  url: string;

  constructor(private http: HttpClient) {
    this.url = `${baseUrl}/api/login`;
  }

  loginUsuario(formulario: any) {
    return this.http.post<any>(this.url + '/login', formulario);
  }

  public logout() {
    sessionStorage.removeItem('dni');
    sessionStorage.removeItem('telefono');
    sessionStorage.removeItem('id');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('rol');
    sessionStorage.removeItem('roles');
    sessionStorage.removeItem('nombre');
  }

  public userLoggedIn() {
    return sessionStorage.getItem('nombre') != null;
  }

  public userLogged() {
    return sessionStorage.getItem('nombre');
  }

  public rolLogged() {
    return sessionStorage.getItem('rol');
  }

  public rolesLogged(): string[] {
    const raw = sessionStorage.getItem('roles');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // Fallback a rol único si el JSON guardado es inválido
      }
    }
    const rol = sessionStorage.getItem('rol');
    return rol ? [rol] : [];
  }

  public hasRole(...rolesPermitidos: string[]): boolean {
    const actuales = this.rolesLogged();
    return rolesPermitidos.some((r) => actuales.includes(r));
  }

  public getAvailablePanels(): PanelModuloLink[] {
    if (this.hasRole('admin')) {
      return PANEL_LINKS.filter((p) => p.rol !== 'terminal' || this.hasRole('terminal'));
    }
    return PANEL_LINKS.filter((p) => this.hasRole(p.rol));
  }

  public pacienteLogged() {
    return sessionStorage.getItem('id');
  }

  public idLogged() {
    return sessionStorage.getItem('id');
  }

  getToken(): any {
    if (sessionStorage.getItem('token') != null) {
      return sessionStorage.getItem('token');
    } else {
      return '';
    }
  }
}
