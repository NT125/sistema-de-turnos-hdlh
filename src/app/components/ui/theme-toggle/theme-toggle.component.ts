import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThemeService } from '../../../services/theme.service';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      type="button"
      class="theme-toggle-pill"
      [class.is-dark]="themeService.isDark()"
      [class.on-surface]="variant === 'surface'"
      (click)="themeService.toggleTheme()"
      [attr.aria-label]="themeService.isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
      [title]="themeService.isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'">
      <span class="toggle-icon" aria-hidden="true">
        <svg *ngIf="themeService.isDark(); else moonIcon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="4"></circle>
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>
        </svg>
        <ng-template #moonIcon>
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
          </svg>
        </ng-template>
      </span>
      <span class="toggle-label">{{ themeService.isDark() ? 'Claro' : 'Oscuro' }}</span>
    </button>
  `,
  styles: [`
    :host {
      display: inline-flex;
      width: auto !important;
      flex-shrink: 0;
    }

    .theme-toggle-pill {
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      width: auto !important;
      height: 36px;
      padding: 0 0.85rem !important;
      margin: 0 !important;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.24) !important;
      background: rgba(255, 255, 255, 0.12) !important;
      color: #f8fafc !important;
      font-size: 13px !important;
      font-weight: 700 !important;
      letter-spacing: 0.2px;
      cursor: pointer;
      white-space: nowrap !important;
      backdrop-filter: blur(8px);
      transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.15s ease;
    }

    .theme-toggle-pill:hover {
      background: rgba(255, 255, 255, 0.22) !important;
      border-color: rgba(255, 255, 255, 0.42) !important;
      transform: translateY(-1px);
    }

    .theme-toggle-pill.is-dark {
      background: rgba(251, 191, 36, 0.14) !important;
      border-color: rgba(251, 191, 36, 0.38) !important;
      color: #fde68a !important;
    }

    .theme-toggle-pill.is-dark:hover {
      background: rgba(251, 191, 36, 0.24) !important;
    }

    .theme-toggle-pill.on-surface {
      background: var(--bg-surface, #ffffff) !important;
      border: 1px solid var(--border-strong, #cbd5e1) !important;
      color: var(--heading-color, #252C61) !important;
      box-shadow: var(--shadow-sm);
    }

    .theme-toggle-pill.on-surface.is-dark {
      background: var(--bg-surface-2, #172033) !important;
      border-color: rgba(251, 191, 36, 0.38) !important;
      color: #fde68a !important;
    }

    .toggle-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: auto !important;
      color: inherit !important;
    }

    .toggle-icon svg {
      width: 15px !important;
      height: 15px !important;
      color: inherit !important;
      stroke: currentColor !important;
      display: block;
    }

    .toggle-label {
      width: auto !important;
      color: inherit !important;
      font-size: 12.5px !important;
      line-height: 1;
    }
  `]
})
export class ThemeToggleComponent {
  @Input() variant: 'nav' | 'surface' = 'nav';
  constructor(public themeService: ThemeService) {}
}
