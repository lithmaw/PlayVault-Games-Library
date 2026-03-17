import React, { useState, useEffect, useMemo } from 'react';
import { Ticket, Plus, Trash2, Tag, Percent, Pencil, X, Check } from 'lucide-react';
import Sidebar from '../components/Sidebar';

const API_BASE = 'http://localhost:8081/api/coupons';

const ADMIN_AUTH_KEY = 'playvault:adminAuthed';
const isAdminAuthed = () => localStorage.getItem(ADMIN_AUTH_KEY) === 'true';

const SCOPE_OPTIONS = [
  { value: 'all',      label: 'All Games'        },
  { value: 'platform', label: 'By Platform'      },
  { value: 'genre',    label: 'By Genre'         },
  { value: 'specific', label: 'Specific Game ID' },
];

// ─── Reusable label wrapper ───────────────────────────────────────────────
const Field = ({ label, children }) => (
  <label className="flex flex-col gap-2">
    <span className="text-xs uppercase tracking-widest text-neutral-400">{label}</span>
    {children}
  </label>
);

// ─── Single coupon row ────────────────────────────────────────────────────
const CouponCard = ({ coupon, onDelete, onEdit, isAdmin }) => {
  const scopeLabel = SCOPE_OPTIONS.find((o) => o.value === coupon.scope)?.label ?? coupon.scope;

  return (
    <div className="group relative flex items-start gap-4 rounded-xl border border-[#1B1B1B] bg-[#0F0F0F] p-4 hover:border-[#FF7021]/30 transition-colors">
      <div className="mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#FF7021]/10">
        <Ticket size={18} className="text-[#FF7021]" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-mono text-sm font-bold tracking-widest text-white border border-dashed border-[#FF7021] bg-[#FF7021]/10 px-2.5 py-1 rounded-md">
            {coupon.code}
          </span>
          <span className="flex items-center gap-1 text-sm font-semibold text-[#FF7021]">
            {coupon.discount}% off
          </span>
        </div>

        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-400">
          <span>
            <span className="text-neutral-500 uppercase tracking-wider mr-1">Scope:</span>
            {scopeLabel}
            {coupon.scopeValue ? ` — ${coupon.scopeValue}` : ''}
          </span>
          {coupon.expiresAt && (
            <span>
              <span className="text-neutral-500 uppercase tracking-wider mr-1">Expires:</span>
              {coupon.expiresAt}
            </span>
          )}
          {coupon.maxUses && (
            <span>
              <span className="text-neutral-500 uppercase tracking-wider mr-1">Max uses:</span>
              {coupon.maxUses}
            </span>
          )}
        </div>

        {coupon.description && (
          <p className="mt-1.5 text-xs text-neutral-500 truncate">{coupon.description}</p>
        )}
      </div>

      {isAdmin && (
        <div className="flex-shrink-0 mt-0.5 flex gap-1 opacity-0 group-hover:opacity-100 transition">
          <button
            type="button"
            onClick={() => onEdit(coupon)}
            className="p-2 rounded-lg hover:bg-[#FF7021]/10 text-neutral-500 hover:text-[#FF7021]"
            aria-label="Edit coupon"
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(coupon.id)}
            className="p-2 rounded-lg hover:bg-red-500/10 text-neutral-500 hover:text-red-400"
            aria-label="Delete coupon"
          >
            <Trash2 size={15} />
          </button>
        </div>
      )}
    </div>
  );
};

// ─── Blank form state ─────────────────────────────────────────────────────
const emptyForm = () => ({
  code: '',
  discount: '',
  scope: 'all',
  scopeValue: '',
  expiresAt: '',
  maxUses: '',
  description: '',
});

// ─── Main page ────────────────────────────────────────────────────────────
export default function AdminCouponsPage() {
  const isAdmin = useMemo(() => isAdminAuthed(), []);

  const [coupons, setCoupons]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [editingId, setEditingId] = useState(null); // null = create mode

  const [form, setForm]           = useState(emptyForm());
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus]       = useState({ type: 'idle', message: '' });

  // ── Fetch all coupons on mount ──────────────────────────────────────
  useEffect(() => {
    fetch(`${API_BASE}/getCoupons`)
      .then((r) => r.json())
      .then((data) => setCoupons(data))
      .catch(() => setStatus({ type: 'error', message: 'Failed to load coupons.' }))
      .finally(() => setLoading(false));
  }, []);

  const setField = (key) => (e) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  // ── Populate form for editing ───────────────────────────────────────
  const startEdit = (coupon) => {
    setEditingId(coupon.id);
    setForm({
      code:        coupon.code,
      discount:    String(coupon.discount),
      scope:       coupon.scope ?? 'all',
      scopeValue:  coupon.scopeValue ?? '',
      expiresAt:   coupon.expiresAt ?? '',
      maxUses:     coupon.maxUses != null ? String(coupon.maxUses) : '',
      description: coupon.description ?? '',
    });
    setStatus({ type: 'idle', message: '' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm());
    setStatus({ type: 'idle', message: '' });
  };

  // ── Build payload from form ─────────────────────────────────────────
  const buildPayload = () => ({
    code:        form.code.trim().toUpperCase(),
    discount:    Number(form.discount),
    scope:       form.scope,
    scopeValue:  form.scope !== 'all' ? form.scopeValue.trim() : '',
    expiresAt:   form.expiresAt || null,
    maxUses:     form.maxUses ? Number(form.maxUses) : null,
    description: form.description.trim(),
  });

  // ── Submit: create or update ────────────────────────────────────────
  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: 'idle', message: '' });

    if (!isAdmin) {
      setStatus({ type: 'error', message: 'Access denied. Admins only.' });
      return;
    }

    const payload = buildPayload();

    if (!payload.code) {
      setStatus({ type: 'error', message: 'Coupon code is required.' });
      return;
    }
    if (isNaN(payload.discount) || payload.discount <= 0 || payload.discount > 100) {
      setStatus({ type: 'error', message: 'Discount must be between 1 and 100.' });
      return;
    }

    setSubmitting(true);
    try {
      if (editingId !== null) {
        // ── PUT ──────────────────────────────────────────────────────
        const res = await fetch(`${API_BASE}/updateCoupon/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Failed to update coupon.');
        }

        const updated = await res.json();
        setCoupons((prev) => prev.map((c) => (c.id === editingId ? updated : c)));
        setStatus({ type: 'success', message: `Coupon "${updated.code}" updated.` });
        cancelEdit();
      } else {
        // ── POST ─────────────────────────────────────────────────────
        const res = await fetch(`${API_BASE}/addCoupon`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Failed to create coupon.');
        }

        const created = await res.json();
        setCoupons((prev) => [created, ...prev]);
        setStatus({ type: 'success', message: `Coupon "${created.code}" created.` });
        setForm(emptyForm());
      }
    } catch (err) {
      setStatus({ type: 'error', message: err?.message || 'Something went wrong.' });
    } finally {
      setSubmitting(false);
    }
  };

  // ── Delete ──────────────────────────────────────────────────────────
  const onDelete = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/deleteCoupon/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed.');
      setCoupons((prev) => prev.filter((c) => c.id !== id));
      if (editingId === id) cancelEdit();
    } catch (err) {
      setStatus({ type: 'error', message: err?.message || 'Failed to delete coupon.' });
    }
  };

  // ── Render ───────────────────────────────────────────────────────────
  return (
    <div className="flex h-screen bg-[#0E0E0E] text-white font-sans overflow-hidden p-6">
      <Sidebar />

      <main className="flex-1 p-10 overflow-y-auto">
        <div className="max-w-[900px]">
          {/* Header */}
          <div className="flex items-center gap-3 mb-2">
            <Tag size={22} className="text-[#FF7021]" />
            <h1 className="text-[28px] font-semibold tracking-wide">Coupons</h1>
          </div>
          <p className="text-sm text-neutral-400 mb-6">
            Create and manage discount coupons. Coupons are stored in the database and shown on
            game detail cards for players to copy.
          </p>

          {!isAdmin && (
            <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-red-200 text-sm">
              Access denied. Use the profile dropdown and log in as{' '}
              <span className="font-mono">admin</span> / <span className="font-mono">pass</span> to
              unlock this page.
            </div>
          )}

          {/* ── Create / Edit form ───────────────────────────────────────── */}
          <form onSubmit={onSubmit} className="rounded-2xl border border-[#1B1B1B] bg-[#0F0F0F] p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white/80">
                {editingId !== null ? 'Edit Coupon' : 'New Coupon'}
              </h2>
              {editingId !== null && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="flex items-center gap-1 text-xs text-neutral-500 hover:text-white transition"
                >
                  <X size={14} /> CANCEL
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Code */}
              <Field label="Coupon Code *">
                <input
                  value={form.code}
                  onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                  className="inputCls tracking-widest"
                  placeholder="e.g. SAVE20"
                />
              </Field>

              {/* Discount % */}
              <Field label="Discount % *">
                <div className="relative">
                  <input
                    value={form.discount}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, discount: e.target.value.replace(/[^\d.]/g, '') }))
                    }
                    className="inputCls pr-10"
                    placeholder="e.g. 20"
                    inputMode="decimal"
                  />
                  <Percent
                    size={14}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none"
                  />
                </div>
              </Field>

              {/* Scope */}
              <Field label="Applies To">
                <select
                  value={form.scope}
                  onChange={(e) => setForm((p) => ({ ...p, scope: e.target.value, scopeValue: '' }))}
                  className="inputCls"
                >
                  {SCOPE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value} className="bg-[#0F0F0F]">
                      {o.label}
                    </option>
                  ))}
                </select>
              </Field>

              {/* Scope value (conditional) */}
              {form.scope !== 'all' && (
                <Field
                  label={
                    form.scope === 'platform' ? 'Platform name'
                    : form.scope === 'genre'   ? 'Genre name'
                                               : 'Game ID'
                  }
                >
                  <input
                    value={form.scopeValue}
                    onChange={setField('scopeValue')}
                    className="inputCls"
                    placeholder={
                      form.scope === 'platform' ? 'e.g. PC'
                      : form.scope === 'genre'  ? 'e.g. RPG'
                                                : 'game-id-here'
                    }
                  />
                </Field>
              )}

              {/* Expiry */}
              <Field label="Expires On (optional)">
                <input
                  type="date"
                  value={form.expiresAt ?? ''}
                  onChange={setField('expiresAt')}
                  className="inputCls [color-scheme:dark]"
                />
              </Field>

              {/* Max uses */}
              <Field label="Max Uses (optional)">
                <input
                  value={form.maxUses}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, maxUses: e.target.value.replace(/\D/g, '') }))
                  }
                  className="inputCls"
                  placeholder="Leave blank for unlimited"
                  inputMode="numeric"
                />
              </Field>

              {/* Description */}
              <Field label="Internal Note (optional)">
                <input
                  value={form.description}
                  onChange={setField('description')}
                  className="inputCls md:col-span-2"
                  placeholder="e.g. Summer sale promo"
                />
              </Field>
            </div>

            {status.type !== 'idle' && (
              <div
                className={[
                  'mt-4 rounded-lg px-4 py-3 text-sm border',
                  status.type === 'success'
                    ? 'border-green-500/30 bg-green-500/5 text-green-200'
                    : 'border-red-500/30 bg-red-500/5 text-red-200',
                ].join(' ')}
              >
                {status.message}
              </div>
            )}

            <div className="mt-5 flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting || !isAdmin}
                className={[
                  'flex items-center gap-2 px-5 py-3 rounded-lg font-semibold transition',
                  submitting || !isAdmin
                    ? 'bg-[#FF7021]/40 text-black/60 cursor-not-allowed'
                    : 'bg-[#FF7021] text-black hover:brightness-95',
                ].join(' ')}
              >
                {editingId !== null ? <Check size={16} /> : <Plus size={16} />}
                {submitting
                  ? editingId !== null ? 'Saving…' : 'Creating…'
                  : editingId !== null ? 'Save Changes' : 'Create Coupon'}
              </button>
            </div>
          </form>

          {/* ── Coupon list ────────────────────────────────────────────────── */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white/80">
                Active Coupons
                {coupons.length > 0 && (
                  <span className="ml-2 text-xs font-normal text-neutral-500">
                    ({coupons.length})
                  </span>
                )}
              </h2>
            </div>

            {loading ? (
              <div className="rounded-xl border border-dashed border-[#1B1B1B] p-10 text-center text-neutral-500 text-sm">
                Loading coupons…
              </div>
            ) : coupons.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#1B1B1B] p-10 text-center text-neutral-500 text-sm">
                No coupons yet. Create one above.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {coupons.map((coupon) => (
                  <CouponCard
                    key={coupon.id}
                    coupon={coupon}
                    onDelete={onDelete}
                    onEdit={startEdit}
                    isAdmin={isAdmin}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}