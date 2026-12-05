"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminShell, useAdminSession } from "../../../components/AdminShell";
import { request } from "../../../lib/api";
import { CsvExport, PageControls } from "../../../components/AdminListTools";

type User = {
  id: string;
  full_name: string;
  phone: string | null;
  city: string | null;
  role: string;
  is_suspended: boolean;
  created_at: string;
};
type DeletionRequest = { id: string; user_id: string; full_name: string | null; phone: string | null; role: string; status: string; requested_at: string; blocked_reason: string | null; blockers: string[] };
export default function UsersPage() {
  const token = useAdminSession();
  const [users, setUsers] = useState<User[]>([]);
  const [deletionRequests, setDeletionRequests] = useState<DeletionRequest[]>([]);
  const [deletionBusy, setDeletionBusy] = useState<string | null>(null);
  const [supportPhone, setSupportPhone] = useState('');
  const [verificationNote, setVerificationNote] = useState('');
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [message, setMessage] = useState("");
  async function load() {
    if (!token) return;
    try {
      const [data, deletionData] = await Promise.all([
        request(`/users?q=${encodeURIComponent(query)}&page=${page}&limit=50`) as Promise<{ users: User[]; pagination: { has_more: boolean } }>,
        request('/account-deletion-requests') as Promise<{ requests: DeletionRequest[] }>,
      ]);
      setUsers(data.users);
      setHasMore(data.pagination.has_more);
      setDeletionRequests(deletionData.requests);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to load users.",
      );
    }
  }
  useEffect(() => {
    void load();
  }, [token, query, page]);
  const filtered = useMemo(() => users, [users]);
  async function toggle(user: User) {
    const reason = user.is_suspended
      ? null
      : window.prompt("Reason for suspension:");
    if (!user.is_suspended && !reason) return;
    await request(`/users/${user.id}/suspension`, {
      method: "PATCH",
      body: JSON.stringify({ is_suspended: !user.is_suspended, reason }),
    });
    void load();
  }
  async function completeDeletion(item: DeletionRequest) {
    if (item.blockers.length) return;
    if (!window.confirm(`Complete deletion for ${item.full_name || item.phone || item.user_id}? This revokes access, removes personal profile data, and retains deidentified financial history.`)) return;
    setDeletionBusy(item.id); setMessage('');
    try {
      await request(`/account-deletion-requests/${item.id}/complete`, { method: 'POST', body: '{}' });
      setMessage('Account deletion completed. Access was revoked and personal profile data removed.');
      await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to complete deletion.'); }
    finally { setDeletionBusy(null); }
  }
  async function recordSupportRequest() {
    if (!supportPhone.trim() || verificationNote.trim().length < 10) { setMessage('Enter the account phone and how ownership was verified. Do not enter an OTP or CNIC.'); return; }
    setDeletionBusy('support'); setMessage('');
    try {
      await request('/account-deletion-requests', { method: 'POST', body: JSON.stringify({ phone: supportPhone.trim(), verification_note: verificationNote.trim() }) });
      setSupportPhone(''); setVerificationNote('');
      setMessage('Support deletion request recorded. Review its blockers before completion.');
      await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to record the request.'); }
    finally { setDeletionBusy(null); }
  }
  return (
    <AdminShell active="users">
      <header>
        <div>
          <p className="eyebrow">ACCOUNT OPERATIONS</p>
          <h1>
            Users &amp; Owners <small>({users.length} total)</small>
          </h1>
        </div>
        <CsvExport rows={users.map((user) => ({ name: user.full_name, phone: user.phone, city: user.city, role: user.role, status: user.is_suspended ? "suspended" : "active", joined_at: user.created_at }))} filename={`users-page-${page}.csv`} columns={[{ key: "name", label: "Name" }, { key: "phone", label: "Phone" }, { key: "city", label: "City" }, { key: "role", label: "Role" }, { key: "status", label: "Status" }, { key: "joined_at", label: "Joined" }]} />
      </header>
      {message && <p className="banner-error">{message}</p>}
      <section className="queue" aria-label="Account deletion requests">
        <div className="queue-title"><h2>Account deletion requests</h2><span>{deletionRequests.length} open</span></div>
        <div className="toolbar" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <input aria-label="Support requester phone" placeholder="Verified account phone" value={supportPhone} onChange={(event) => setSupportPhone(event.target.value)} />
          <input aria-label="Identity verification note" placeholder="How ownership was verified (no OTP or CNIC)" value={verificationNote} onChange={(event) => setVerificationNote(event.target.value)} />
          <button className="outline" disabled={deletionBusy === 'support'} onClick={() => void recordSupportRequest()}>Add support request</button>
        </div>
        {deletionRequests.length === 0 ? <p className="empty">No account deletion requests need review.</p> : deletionRequests.map((item) => <article className="queue-row" key={item.id}>
          <div><b>{item.full_name || 'User'} · {item.role}</b><p>{item.phone || 'No phone'} · Requested {new Date(item.requested_at).toLocaleString()}</p>
            <p>{item.blockers.length ? `Resolve first: ${item.blockers.join(', ').replaceAll('_', ' ')}` : 'Eligible for deidentification after final review.'}</p></div>
          <button className="outline" disabled={item.blockers.length > 0 || deletionBusy === item.id} onClick={() => void completeDeletion(item)}>{deletionBusy === item.id ? 'Processing…' : 'Complete deletion'}</button>
        </article>)}
      </section>
      <div className="toolbar">
        <input
          placeholder="Search by name or phone…"
          value={query}
          onChange={(e) => { setPage(1); setQuery(e.target.value); }}
        />
      </div>
      <section className="data-table">
        <div className="table-head user-table">
          <span>Name</span>
          <span>Phone number</span>
          <span>City</span>
          <span>Role</span>
          <span>Status</span>
          <span />
        </div>
        {filtered.map((user) => (
          <div className="table-row user-table" key={user.id}>
            <span>
              <b>{user.full_name}</b>
              <small>
                Joined {new Date(user.created_at).toLocaleDateString()}
              </small>
            </span>
            <span>{user.phone || "—"}</span>
            <span>{user.city || "—"}</span>
            <span className="capitalize">{user.role}</span>
            <span>
              <em
                className={user.is_suspended ? "badge suspended" : "badge live"}
              >
                {user.is_suspended ? "suspended" : "active"}
              </em>
            </span>
            <button
              className={user.is_suspended ? "approve" : "outline"}
              onClick={() => void toggle(user)}
            >
              {user.is_suspended ? "Restore" : "Suspend"}
            </button>
          </div>
        ))}
        {filtered.length === 0 && (
          <p className="empty">No users match this search.</p>
        )}
      </section>
      <PageControls page={page} hasMore={hasMore} onPrevious={() => setPage((value) => Math.max(1, value - 1))} onNext={() => setPage((value) => value + 1)} />
    </AdminShell>
  );
}
