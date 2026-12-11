import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LoginService, PanelModuloLink } from '../../../services/login.service';
import { ThemeToggleComponent } from '../../ui/theme-toggle/theme-toggle.component';

@Component({
  selector: 'app-nav',
  standalone: true,
  imports: [ CommonModule, RouterLink, ThemeToggleComponent ],
  templateUrl: './nav.component.html',
  styleUrl: './nav.component.css'
})
export class NavComponent {
  isNavMenuHidden: boolean = true;
  constructor(public _loginService:LoginService){

  }
  toggleMenu = () => {
    this.isNavMenuHidden = ! this.isNavMenuHidden;
  }
  public logout() {
    this._loginService.logout();
  }
  public getPanelRoute(): string {
    const rol = this._loginService.rolLogged();
    if (rol === 'admin') return '/admin';
    if (rol === 'secretaria') return '/secretaria';
    if (rol === 'recetario') return '/recetario';
    if (rol === 'arancelamiento') return '/arancelamiento';
    if (rol === 'terminal') return '/terminal';
    return '/';
  }
  public getSecondaryPanels(): PanelModuloLink[] {
    return this._loginService.getAvailablePanels().filter(
      (p) => p.rol === 'admin' || p.rol === 'secretaria' || p.rol === 'terminal'
    );
  }
}
