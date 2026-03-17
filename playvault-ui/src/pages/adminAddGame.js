import React, { useMemo, useState, useEffect } from 'react';
import { addGame } from '../GameService';
import Sidebar from '../components/Sidebar';
import { Gamepad2, Plus, Pencil, Trash2 } from 'lucide-react';

const ADMIN_AUTH_KEY = 'playvault:adminAuthed';
const isAdminAuthed = () => localStorage.getItem(ADMIN_AUTH_KEY) === 'true';

const parseScreenshotUrls = (raw) => {
  const parts = String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length ? parts : [];
};

const scrollbarStyles = `
  .carousel-scroll::-webkit-scrollbar {
    height: 4px;
  }
  .carousel-scroll::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.05);
    border-radius: 99px;
  }
  .carousel-scroll::-webkit-scrollbar-thumb {
    background: #FF7021;
    border-radius: 99px;
  }
  .carousel-scroll::-webkit-scrollbar-thumb:hover {
    background: #ff8c4a;
  }
  .carousel-scroll {
    scrollbar-width: thin;
    scrollbar-color: #FF7021 rgba(255, 255, 255, 0.05);
  }
`;

const API_BASE = 'http://localhost:8081/api/games';

const GameCard = ({ game, onEdit, onDelete, isSelected, isAdmin }) => (
  <div
    className={[
      'group relative flex items-start gap-4 rounded-xl border p-4 transition-colors',
      isSelected
        ? 'border-[#FF7021]/60 bg-[#FF7021]/10'
        : 'border-[#1B1B1B] bg-[#0F0F0F] hover:border-[#FF7021]/30',
    ].join(' ')}
  >
    {/* Icon */}
    <div className="mt-0.5 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#FF7021]/10">
      <Gamepad2 size={18} className="text-[#FF7021]" />
    </div>

    {/* Body */}
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-sm font-semibold text-white">{game.title}</span>
        {game.price != null && (
          <span className="text-sm font-semibold text-[#FF7021]">${game.price.toFixed(2)}</span>
        )}
      </div>

      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-neutral-400">
        <span>
          <span className="text-neutral-500 uppercase tracking-wider mr-1">ID:</span>
          {game.id}
        </span>
        {game.platform && (
          <span>
            <span className="text-neutral-500 uppercase tracking-wider mr-1">Platform:</span>
            {game.platform}
          </span>
        )}
        {game.genre && (
          <span>
            <span className="text-neutral-500 uppercase tracking-wider mr-1">Genre:</span>
            {game.genre}
          </span>
        )}
        {game.screenshotUrls?.length > 0 && (
          <span>
            <span className="text-neutral-500 uppercase tracking-wider mr-1">Screenshots:</span>
            {game.screenshotUrls.length}
          </span>
        )}
      </div>
    </div>

    {/* Hover action icons */}
    {isAdmin && (
      <div className="flex-shrink-0 mt-0.5 flex gap-1 opacity-0 group-hover:opacity-100 transition">
        <button
          type="button"
          onClick={() => onEdit(game)}
          className="p-2 rounded-lg hover:bg-[#FF7021]/10 text-neutral-500 hover:text-[#FF7021] transition"
          aria-label="Edit game"
        >
          <Pencil size={15} />
        </button>
        <button
          type="button"
          onClick={() => onDelete(game)}
          className="p-2 rounded-lg hover:bg-red-500/10 text-neutral-500 hover:text-red-400 transition"
          aria-label="Delete game"
        >
          <Trash2 size={15} />
        </button>
      </div>
    )}
  </div>
);

export default function AdminAddGamePage() {
  const isAdmin = useMemo(() => isAdminAuthed(), []);

  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState('');
  const [genre, setGenre] = useState('');
  const [price, setPrice] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [screenshotUrlsRaw, setScreenshotUrlsRaw] = useState('');
  const [gameId, setGameId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const [fetchedGames, setFetchedGames] = useState(null);
  const [selectedGameId, setSelectedGameId] = useState(null);

  useEffect(() => { onFetchAll(); }, []); 

  const onSelectGame = (g) => {
    setSelectedGameId(g.id);
    setGameId(String(g.id));
    setTitle(g.title || '');
    setPlatform(g.platform || '');
    setGenre(g.genre || '');
    setPrice(g.price != null ? String(g.price) : '');
    setImageUrl(g.imageUrl || '');
    setScreenshotUrlsRaw((g.screenshotUrls || []).join(', '));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setStatus({ type: 'idle', message: '' });
  };

  const onDeleteCard = async (g) => {
    if (!isAdmin) return setStatus({ type: 'error', message: 'Access denied.' });

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/deleteGame/${g.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`Server responded with ${res.status}`);
      setStatus({ type: 'success', message: `Game #${g.id} deleted successfully.` });
      // Clear form if deleting the currently selected game
      if (String(g.id) === gameId) {
        setGameId(''); setSelectedGameId(null);
        setTitle(''); setPlatform(''); setGenre('');
        setPrice(''); setImageUrl(''); setScreenshotUrlsRaw('');
      }
      await onFetchAll();
    } catch (err) {
      setStatus({ type: 'error', message: err?.message || 'Failed to delete game.' });
    } finally {
      setSubmitting(false);
    }
  };

  const onCancelEdit = () => {
    setSelectedGameId(null);
    setGameId('');
    setTitle(''); setPlatform(''); setGenre('');
    setPrice(''); setImageUrl(''); setScreenshotUrlsRaw('');
    setStatus({ type: 'idle', message: '' });
  };

  // ── POST 
  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: 'idle', message: '' });

    if (selectedGameId) {
      await onUpdate();
      return;
    }

    if (!isAdmin) {
      setStatus({ type: 'error', message: 'Access denied. Admins only.' });
      return;
    }

    const payload = {
      ...(gameId ? { id: Number(gameId) } : {}),
      title: title.trim(),
      platform: platform.trim(),
      genre: genre.trim(),
      price: price === '' ? null : Number(price),
      imageUrl: imageUrl.trim(),
      screenshotUrls: parseScreenshotUrls(screenshotUrlsRaw),
    };

    if (!payload.title) {
      setStatus({ type: 'error', message: 'Title is required.' });
      return;
    }

    setSubmitting(true);
    try {
      const added = await addGame(payload);
      const addedId = added?.id ?? (gameId ? Number(gameId) : null);
      setStatus({ type: 'success', message: addedId ? `Game #${addedId} added successfully.` : 'Game added successfully.' });
      setTitle(''); setPlatform(''); setGenre('');
      setPrice(''); setImageUrl(''); setScreenshotUrlsRaw('');
      setGameId(''); setSelectedGameId(null);
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || 'Failed to add game.';
      setStatus({ type: 'error', message });
    } finally {
      setSubmitting(false);
    }
  };

  // ── PUT
  const onUpdate = async () => {
    if (!isAdmin) return setStatus({ type: 'error', message: 'Access denied.' });
    if (!gameId) return setStatus({ type: 'error', message: 'Game ID is required to update.' });

    const payload = {
      ...(gameId ? { id: Number(gameId) } : {}),
      title: title.trim(),
      platform: platform.trim(),
      genre: genre.trim(),
      price: price === '' ? null : Number(price),
      imageUrl: imageUrl.trim(),
      screenshotUrls: parseScreenshotUrls(screenshotUrlsRaw),
    };

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/updateGame/${gameId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`Server responded with ${res.status}`);
      setStatus({ type: 'success', message: `Game #${gameId} updated successfully.` });
      await onFetchAll();
    } catch (err) {
      setStatus({ type: 'error', message: err?.message || 'Failed to update game.' });
    } finally {
      setSubmitting(false);
    }
  };

  // ── DELETE
  const onDelete = async () => {
    if (!isAdmin) return setStatus({ type: 'error', message: 'Access denied.' });
    if (!gameId) return setStatus({ type: 'error', message: 'Game ID is required to delete.' });

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/deleteGame/${gameId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`Server responded with ${res.status}`);
      setStatus({ type: 'success', message: `Game #${gameId} deleted successfully.` });
      setGameId(''); setSelectedGameId(null);
      setTitle(''); setPlatform(''); setGenre('');
      setPrice(''); setImageUrl(''); setScreenshotUrlsRaw('');
      await onFetchAll();
    } catch (err) {
      setStatus({ type: 'error', message: err?.message || 'Failed to delete game.' });
    } finally {
      setSubmitting(false);
    }
  };

  // ── GET
  const onFetchAll = async () => {
    try {
      const res = await fetch(`${API_BASE}/getGames`);
      if (!res.ok) throw new Error(`Server responded with ${res.status}`);
      const data = await res.json();
      setFetchedGames(data);
    } catch (err) {
      setStatus({ type: 'error', message: err?.message || 'Failed to fetch games.' });
    }
  };

  return (
    <div className="flex h-screen bg-[#0E0E0E] text-white font-sans overflow-hidden p-6">
      <style>{scrollbarStyles}</style>
      <Sidebar />

      <main className="flex-1 p-10 overflow-y-auto">
        <div className="max-w-[900px]">

          {/* ── Header row ── */}
          <div className="flex items-center gap-3 mb-2">
            <Gamepad2 size={22} className="text-[#FF7021]" />
            <h1 className="text-[28px] font-semibold tracking-wide">
              {selectedGameId ? `Edit Game #${selectedGameId}` : 'Add Game'}
            </h1>
          </div>

          <p className="text-sm text-neutral-400 mb-6">
            {selectedGameId
              ? 'Update the fields below and click Save Changes.'
              : 'Create a new game entry in the catalog.'}
          </p>

          {!isAdmin && (
            <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-red-200">
              Access denied. Use the profile dropdown (3 dots) and log in as{' '}
              <span className="font-mono">admin</span> /{' '}
              <span className="font-mono">pass</span> to unlock this page.
            </div>
          )}

          <form onSubmit={onSubmit} className="rounded-2xl border border-[#1B1B1B] bg-[#0F0F0F] p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              <label className="flex flex-col gap-2 md:col-span-2">
                <span className="text-xs uppercase tracking-widest text-neutral-400">
                  Game ID{' '}
                  <span className="normal-case text-neutral-500">(optional for ADD, required for UPDATE & DELETE)</span>
                  {selectedGameId && (
                    <span className="ml-2 text-[#FF7021]">— editing #{selectedGameId}</span>
                  )}
                </span>
                <input
                  value={gameId}
                  onChange={(e) => {
                    setGameId(e.target.value.replace(/\D/g, ''));
                    setSelectedGameId(null);
                  }}
                  className="inputCls"
                  placeholder="e.g. 3"
                  inputMode="numeric"
                />
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-xs uppercase tracking-widest text-neutral-400">Title *</span>
                <input value={title} onChange={(e) => setTitle(e.target.value)} className="inputCls" placeholder="e.g. Hollow Knight" />
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-xs uppercase tracking-widest text-neutral-400">Platform</span>
                <input value={platform} onChange={(e) => setPlatform(e.target.value)} className="inputCls" placeholder="e.g. PC, PS5" />
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-xs uppercase tracking-widest text-neutral-400">Genre</span>
                <input value={genre} onChange={(e) => setGenre(e.target.value)} className="inputCls" placeholder="e.g. Action, RPG" />
              </label>

              <label className="flex flex-col gap-2">
                <span className="text-xs uppercase tracking-widest text-neutral-400">Price</span>
                <input value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ''))} className="inputCls" placeholder="e.g. 19.99" inputMode="decimal" />
              </label>

              <label className="flex flex-col gap-2 md:col-span-2">
                <span className="text-xs uppercase tracking-widest text-neutral-400">Cover Image URL</span>
                <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="inputCls" placeholder="https://..." />
              </label>

              <label className="flex flex-col gap-2 md:col-span-2">
                <span className="text-xs uppercase tracking-widest text-neutral-400">Screenshot URLs (comma-separated)</span>
                <textarea value={screenshotUrlsRaw} onChange={(e) => setScreenshotUrlsRaw(e.target.value)} className="carousel-scroll inputCls" placeholder="https://.../1.jpg, https://.../2.jpg" />
              </label>
            </div>

            {status.type !== 'idle' && (
              <div className={['mt-4 rounded-lg px-4 py-3 text-sm border', status.type === 'success' ? 'border-green-500/30 bg-green-500/5 text-green-200' : 'border-red-500/30 bg-red-500/5 text-red-200'].join(' ')}>
                {status.message}
              </div>
            )}

            <div className="mt-5 flex items-center gap-3">
              <button
                type="submit"
                disabled={submitting || !isAdmin}
                className={['flex items-center gap-2 px-3 py-3 rounded-lg font-semibold transition', submitting || !isAdmin ? 'bg-[#FF7021]/40 text-black/60 cursor-not-allowed' : 'bg-[#FF7021] text-black hover:brightness-95'].join(' ')}
              >
                {selectedGameId ? <Pencil size={18} /> : <Plus size={18} />}
                {submitting
                  ? (selectedGameId ? 'Saving…' : 'Adding…')
                  : (selectedGameId ? 'Save Changes' : 'Add Game')}
              </button>

              {selectedGameId && (
                <button
                  type="button"
                  onClick={onCancelEdit}
                  disabled={submitting}
                  className="px-3 py-3 rounded-lg font-semibold transition border border-[#1B1B1B] text-neutral-400 hover:text-white hover:border-neutral-500"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {/* ── Games list ── */}
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white/80">
                All Games
                {fetchedGames?.length > 0 && (
                  <span className="ml-2 text-xs font-normal text-neutral-500">
                    ({fetchedGames.length})
                  </span>
                )}
              </h2>
            </div>

            {fetchedGames === null ? (
              <div className="rounded-xl border border-dashed border-[#1B1B1B] p-10 text-center text-neutral-500 text-sm">
                Loading games…
              </div>
            ) : fetchedGames.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#1B1B1B] p-10 text-center text-neutral-500 text-sm">
                No games found.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {fetchedGames.map((g) => (
                  <GameCard
                    key={g.id}
                    game={g}
                    onEdit={onSelectGame}
                    onDelete={onDeleteCard}
                    isSelected={selectedGameId === g.id}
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