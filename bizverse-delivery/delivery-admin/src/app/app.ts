import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';

type Tab = 'overview' | 'partners' | 'settlements' | 'reports';
type Partner = { id: string; external_partner_id: string; vehicle_type: string; zone_code: string; verification_status: string; is_online: boolean; max_weight_kg: number };
type Settlement = { id: string; partner_id: string; amount: number; currency: string; status: string; requested_at: string; payout_reference?: string | null; rejection_reason?: string | null };
type Overview = { total_partners: number; online_partners: number; pending_verifications: number; active_deliveries: number; pending_assignments: number; completed_deliveries: number; failed_deliveries: number; partner_earnings: number; platform_revenue: number; reserved_settlements: number; settlement_queue: number };
type DailyReport = { date: string; completed_deliveries: number; customer_fees: number; partner_earnings: number; platform_revenue: number };
type AuthResponse = { access_token: string; expires_at: string; admin_id: string; tenant_id: string; display_name: string; email: string; workspace_name: string };

const EMPTY_OVERVIEW: Overview = { total_partners: 0, online_partners: 0, pending_verifications: 0, active_deliveries: 0, pending_assignments: 0, completed_deliveries: 0, failed_deliveries: 0, partner_earnings: 0, platform_revenue: 0, reserved_settlements: 0, settlement_queue: 0 };

@Component({
  selector: 'bv-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('BizVerse Go');
  readonly tab = signal<Tab>('overview');
  readonly connected = signal(false);
  readonly authMode = signal<'signin' | 'signup'>('signin');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly overview = signal<Overview>(EMPTY_OVERVIEW);
  readonly partners = signal<Partner[]>([]);
  readonly settlements = signal<Settlement[]>([]);
  readonly reports = signal<DailyReport[]>([]);
  apiUrl = 'http://localhost:8001';
  accessToken = '';
  displayName = '';
  workspaceName = '';
  email = '';
  password = '';
  confirmPassword = '';
  payoutReference = '';
  rejectionReason = '';

  constructor(private readonly http: HttpClient) {
    this.accessToken = sessionStorage.getItem('bizverse-go-admin-token') || '';
    if (this.accessToken) this.connect();
  }

  private headers(): HttpHeaders { return new HttpHeaders({ Authorization: `Bearer ${this.accessToken}` }); }
  private endpoint(path: string): string { return `${this.apiUrl.trim().replace(/\/$/, '')}/api/v1/delivery${path}`; }

  setAuthMode(mode: 'signin' | 'signup'): void { this.authMode.set(mode); this.error.set(''); this.notice.set(''); }

  authenticate(): void {
    this.error.set(''); this.notice.set('');
    this.email = this.email.trim();
    if (this.authMode() === 'signup' && this.password !== this.confirmPassword) { this.error.set('The passwords do not match.'); return; }
    const isSignup = this.authMode() === 'signup';
    const path = isSignup ? '/auth/register' : '/auth/login';
    const body = isSignup
      ? { email: this.email, password: this.password, display_name: this.displayName.trim(), workspace_name: this.workspaceName.trim() }
      : { email: this.email, password: this.password };
    this.busy.set(true);
    this.http.post<AuthResponse>(this.endpoint(path), body).subscribe({
      next: (result) => { this.accessToken = result.access_token; this.connect(); },
      error: (err) => this.fail(err),
    });
  }

  connect(): void {
    this.error.set(''); this.notice.set('');
    this.apiUrl = this.apiUrl.trim().replace(/\/$/, '');
    this.accessToken = this.accessToken.trim();
    if (!this.apiUrl || !this.accessToken) { this.error.set('Sign in to continue.'); return; }
    this.busy.set(true);
    this.http.get<Overview>(this.endpoint('/admin/overview'), { headers: this.headers() }).subscribe({
      next: (data) => {
        this.overview.set(data); this.connected.set(true); this.busy.set(false);
        sessionStorage.setItem('bizverse-go-admin-token', this.accessToken);
        this.loadTab(this.tab());
      },
      error: (err) => { this.busy.set(false); this.connected.set(false); this.fail(err); },
    });
  }

  disconnect(): void { this.connected.set(false); this.accessToken = ''; this.password = ''; this.confirmPassword = ''; sessionStorage.removeItem('bizverse-go-admin-token'); }
  selectTab(tab: Tab): void { this.tab.set(tab); this.error.set(''); this.notice.set(''); if (this.connected()) this.loadTab(tab); }
  refresh(): void { this.loadTab(this.tab()); }

  loadTab(tab: Tab): void {
    if (!this.connected()) return;
    this.busy.set(true);
    if (tab === 'overview') {
      this.http.get<Overview>(this.endpoint('/admin/overview'), { headers: this.headers() }).subscribe({ next: (data) => { this.overview.set(data); this.busy.set(false); }, error: (err) => this.fail(err) });
    } else if (tab === 'partners') {
      this.http.get<Partner[]>(this.endpoint('/partners'), { headers: this.headers() }).subscribe({ next: (data) => { this.partners.set(data); this.busy.set(false); }, error: (err) => this.fail(err) });
    } else if (tab === 'settlements') {
      this.http.get<Settlement[]>(this.endpoint('/admin/settlements'), { headers: this.headers() }).subscribe({ next: (data) => { this.settlements.set(data); this.busy.set(false); }, error: (err) => this.fail(err) });
    } else {
      this.http.get<{ daily: DailyReport[] }>(this.endpoint('/admin/reports?days=30'), { headers: this.headers() }).subscribe({ next: (data) => { this.reports.set(data.daily); this.busy.set(false); }, error: (err) => this.fail(err) });
    }
  }

  setVerification(partner: Partner, verification_status: string): void {
    this.action(this.http.patch<Partner>(this.endpoint(`/partners/${partner.id}/verification`), { verification_status }, { headers: this.headers() }), 'Partner verification updated.', 'partners');
  }

  reviewSettlement(settlement: Settlement, action: 'APPROVE' | 'REJECT' | 'PAID'): void {
    const body: { action: string; payout_reference?: string; reason?: string } = { action };
    if (action === 'PAID') body.payout_reference = this.payoutReference.trim();
    if (action === 'REJECT') body.reason = this.rejectionReason.trim() || 'Rejected by delivery administrator';
    const message = action === 'PAID' ? 'Settlement marked paid.' : action === 'APPROVE' ? 'Settlement approved.' : 'Settlement rejected.';
    this.action(this.http.patch<Settlement>(this.endpoint(`/admin/settlements/${settlement.id}`), body, { headers: this.headers() }), message, 'settlements');
  }

  private action(request: Observable<unknown>, message: string, tab: Tab): void {
    this.busy.set(true); this.error.set('');
    request.subscribe({ next: () => { this.notice.set(message); this.busy.set(false); this.loadTab(tab); }, error: (err) => this.fail(err) });
  }

  private fail(err: { error?: { detail?: unknown }; status?: number }): void {
    this.busy.set(false);
    const message = err.status === 0
      ? 'Could not reach the local delivery API. Keep the phone connected by USB and start the delivery API on this PC.'
      : err.status === 401 || err.status === 403
        ? 'Your sign-in expired or does not have admin permission.'
        : 'The request could not be completed.';
    this.error.set(this.readableDetail(err.error?.detail) || message);
  }

  private readableDetail(detail: unknown): string | undefined {
    if (typeof detail === 'string') return detail;
    if (!Array.isArray(detail)) return undefined;
    const messages = detail.flatMap((item: unknown) => {
      if (typeof item !== 'object' || item === null) return [];
      const entry = item as { loc?: unknown; msg?: unknown };
      const location = Array.isArray(entry.loc) ? entry.loc.map(String) : [];
      if (location.includes('password') && typeof entry.msg === 'string' && /at least 12 characters/i.test(entry.msg)) {
        return ['Choose a password with at least 12 characters.'];
      }
      if (typeof entry.msg === 'string') return [entry.msg.replace(/^Value error,\s*/i, '')];
      return [];
    });
    return messages.length ? messages.join(' ') : undefined;
  }

  money(value: number): string { return Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
}
