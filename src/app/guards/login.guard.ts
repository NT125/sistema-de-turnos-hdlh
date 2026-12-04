import { Router } from '@angular/router';
import { inject } from '@angular/core';
import { LoginService } from '../services/login.service';

function checkRolesGuard(...rolesPermitidos: string[]): boolean {
    const router = inject(Router);
    const loginService = inject(LoginService);
    if (sessionStorage.getItem('token') && loginService.hasRole(...rolesPermitidos)) {
        return true;
    }
    router.navigate(['/']);
    return false;
}

export const loginGuardAdmin = () => checkRolesGuard('admin');

export const loginGuardTerminal = () => checkRolesGuard('terminal');

export const loginGuardSecretaria = () => checkRolesGuard('secretaria', 'admin');

export const loginGuardRecetario = () => checkRolesGuard('recetario', 'admin');

export const loginGuardArancelamiento = () => checkRolesGuard('arancelamiento', 'admin');

export const loginGuardPaciente = () => {
    const router = inject(Router);
    if (sessionStorage.getItem('token')) {
        if (Number(sessionStorage.getItem('strikes')) <= 3) {
            return true;
        }
        router.navigate(['baneado']);
        return false;
    } else {
        router.navigate(['/']);
        return false;
    }
};
