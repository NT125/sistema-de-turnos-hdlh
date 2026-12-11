import { Component } from '@angular/core';
import { LoginService, PanelModuloLink } from '../../../services/login.service';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ThemeToggleComponent } from '../../ui/theme-toggle/theme-toggle.component';

@Component({
  selector: 'app-admin-nav',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, ThemeToggleComponent],
  templateUrl: './admin-nav.component.html',
  styleUrl: './admin-nav.component.css'
})
export class AdminNavComponent {
  constructor(public _loginService: LoginService, private router: Router) {}

  public logout() {
    this._loginService.logout();
    this.router.navigateByUrl('/');
  }

  public getPanels(): PanelModuloLink[] {
    return this._loginService.getAvailablePanels();
  }
}
