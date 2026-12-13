import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './auth/auth.service';
import { navItemsFor } from './nav-items';
import { NoticeService } from './notice/notice.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly notice = inject(NoticeService);
  private readonly router = inject(Router);

  protected readonly roleLabel = computed(() => (this.auth.role() === 'MANAGER' ? 'Manager' : 'Attendant'));

  /** The badge already says "Manager", so a user called "manager" isn't named twice. */
  protected readonly showUsername = computed(() => {
    const username = this.auth.currentUser()?.username ?? '';
    return username.toLowerCase() !== this.roleLabel().toLowerCase();
  });

  /** Only the links the signed-in user's role may use. */
  protected readonly navItems = computed(() => navItemsFor(this.auth.role()));

  protected signOut(): void {
    this.auth.logout();
    this.notice.dismiss();
    this.router.navigateByUrl('/login');
  }
}
