import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Heart, ChevronDown } from 'lucide-react';
import { easeOut, motion } from 'motion/react';
import { getGames } from './GameService';
import GameDetailsModal from './components/GameDetailsModal';
import Sidebar from './components/Sidebar';

const FAVORITES_KEY = 'playvault:favorites';
const PRIVATE_KEY = 'playvault:private';

// Add this component above FigmaLayout
const GameCard3D = ({ game, favoriteIds, toggleFavorite, onClick }) => {
  const cardRef = useRef(null);
  const [transform, setTransform] = useState('');
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e) => {
    const card = cardRef.current;
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const rotateX = ((y - cy) / cy) * -12;
    const rotateY = ((x - cx) / cx) * 12;
    setTransform(
      `perspective(600px) scale3d(1.06,1.06,1.06) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`
    );
    setGlare({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 0.18,
    });
  };

  const handleMouseLeave = () => {
    setTransform('perspective(600px) scale3d(1,1,1) rotateX(0deg) rotateY(0deg)');
    setGlare((g) => ({ ...g, opacity: 0 }));
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className="w-[180px] shrink-0 rounded-xl overflow-hidden cursor-pointer group relative"
      style={{
        transform,
        transition: 'transform 0.08s ease-out',
        willChange: 'transform',
        transformStyle: 'preserve-3d',
      }}
    >
      <div className="aspect-[2/3] w-full bg-neutral-800 relative">
        {/* Glare overlay */}
        <div
          className="absolute inset-0 z-20 rounded-xl pointer-events-none"
          style={{
            background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,${glare.opacity}) 0%, transparent 65%)`,
            transition: 'opacity 0.15s ease',
          }}
        />

        <motion.button
          type="button"
          aria-label={favoriteIds.includes(game.id) ? 'Unfavorite' : 'Favorite'}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(game.id);
          }}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 520, damping: 26, mass: 0.35 }}
          className={[
            'absolute top-2 right-2 z-10',
            'w-9 h-9 rounded-full',
            'flex items-center justify-center',
            'bg-black/60 hover:bg-black/75 transition-colors',
            favoriteIds.includes(game.id) ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
          ].join(' ')}
        >
          <Heart
            size={18}
            className={favoriteIds.includes(game.id) ? 'text-[#FF7021] fill-[#FF7021]' : 'text-white'}
          />
        </motion.button>

        <img
          src={game.imageUrl}
          alt={game.title}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="180" height="270" viewBox="0 0 180 270"><rect fill="%23333" width="180" height="270"/><text x="50%" y="50%" fill="%23666" text-anchor="middle" dy=".3em" font-size="14">No cover</text></svg>';
          }}
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300" />
        <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent p-3">
          <p className="font-medium text-sm truncate">{game.title}</p>
          <p className="text-xs text-neutral-400 truncate">{(game.platform || '—')} · {game.genre || '—'}</p>
        </div>
      </div>
    </div>
  );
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
  /* Firefox */
  .carousel-scroll {
    scrollbar-width: thin;
    scrollbar-color: #FF7021 rgba(255, 255, 255, 0.05);
  }
`;

const loadFavoriteIds = () => {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map((x) => Number(x)).filter((n) => Number.isFinite(n)) : [];
  } catch {
    return [];
  }
};

const saveFavoriteIds = (ids) => {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(new Set(ids))));
};

const loadPrivateIds = () => {
  try {
    const raw = localStorage.getItem(PRIVATE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map((x) => Number(x)).filter((n) => Number.isFinite(n)) : [];
  } catch {
    return [];
  }
};

const savePrivateIds = (ids) => {
  localStorage.setItem(PRIVATE_KEY, JSON.stringify(Array.from(new Set(ids))));
};

const FigmaLayout = () => {
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [favoriteIds, setFavoriteIds] = useState(() => loadFavoriteIds());
  const [privateIds, setPrivateIds] = useState(() => loadPrivateIds());
  const [selectedGame, setSelectedGame] = useState(null);
  const [sortOption, setSortOption] = useState('default');
  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    getGames()
      .then((response) => setGames(response.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const toggleFavorite = (id) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavoriteIds(next);
      return next;
    });
  };

  const togglePrivate = (id) => {
    setPrivateIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      savePrivateIds(next);
      return next;
    });
  };

  const sortedGames = useMemo(() => {
    const list = [...games];
    if (sortOption === 'alpha') {
      return list.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    }
    if (sortOption === 'price-asc') {
      return list.sort((a, b) => {
        const pa = Number(a.price);
        const pb = Number(b.price);
        const va = Number.isFinite(pa) ? pa : Number.POSITIVE_INFINITY;
        const vb = Number.isFinite(pb) ? pb : Number.POSITIVE_INFINITY;
        return va - vb;
      });
    }
    if (sortOption === 'price-desc') {
      return list.sort((a, b) => {
        const pa = Number(a.price);
        const pb = Number(b.price);
        const va = Number.isFinite(pa) ? pa : Number.NEGATIVE_INFINITY;
        const vb = Number.isFinite(pb) ? pb : Number.NEGATIVE_INFINITY;
        return vb - va;
      });
    }
    return list;
  }, [games, sortOption]);

  return (
    <>
      <style>{scrollbarStyles}</style>
      <div className="flex h-screen bg-[#0E0E0E] text-white font-sans overflow-hidden p-6">

        <Sidebar />

        <div className="flex flex-1 gap-6">
          {/* Main Content Area */}
          <main className="flex-1 p-10 overflow-y-auto scrollbar-hide">
            <div className="max-w-[1400px]">
              <div className='flex justify-between'>
              <h1 className="text-[28px] font-semibold mb-6 tracking-wide">Games Catalog</h1>
                <div className="relative w-[200px]">
                  <button
                    type="button"
                    onClick={() => setFilterOpen((v) => !v)}
                    className="w-full flex items-center justify-between rounded-lg border border-[#1B1B1B] bg-[#111111] px-4 py-3 text-sm text-white hover:bg-[#151515] transition-colors"
                  >
                    <span className="font-medium">Filter</span>
                    <ChevronDown size={16} className="text-neutral-300" />
                  </button>

                  {filterOpen && (
                    <div className="absolute right-0 mt-2 w-full rounded-lg border border-[#1B1B1B] bg-[#111111] shadow-xl z-20 overflow-hidden"
                      initial={{ y: -20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1, }}
                      transition={{ duration: 0.2, ease: "easeOut" }}>
                      <div className="px-4 py-2 border-b border-white/5">
                        <p className="text-xs text-neutral-400">Sort games</p>
                      </div>
                      <div className="py-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSortOption('default');
                            setFilterOpen(false);
                          }}
                          className={[
                            'w-full text-left px-4 py-2 text-sm hover:bg-white/5 transition-colors',
                            sortOption === 'default' ? 'text-[#FF7021]' : 'text-neutral-200',
                          ].join(' ')}
                        >
                          Default order
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSortOption('alpha');
                            setFilterOpen(false);
                          }}
                          className={[
                            'w-full text-left px-4 py-2 text-sm hover:bg-white/5 transition-colors',
                            sortOption === 'alpha' ? 'text-[#FF7021]' : 'text-neutral-200',
                          ].join(' ')}
                        >
                          Alphabetical (A–Z)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSortOption('price-asc');
                            setFilterOpen(false);
                          }}
                          className={[
                            'w-full text-left px-4 py-2 text-sm hover:bg-white/5 transition-colors',
                            sortOption === 'price-asc' ? 'text-[#FF7021]' : 'text-neutral-200',
                          ].join(' ')}
                        >
                          Price: Low to High
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSortOption('price-desc');
                            setFilterOpen(false);
                          }}
                          className={[
                            'w-full text-left px-4 py-2 text-sm hover:bg-white/5 transition-colors',
                            sortOption === 'price-desc' ? 'text-[#FF7021]' : 'text-neutral-200',
                          ].join(' ')}
                        >
                          Price: High to Low
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>


              {loading && (
                <p className="text-neutral-400">Loading games...</p>
              )}
              {error && (
                <p className="text-red-400">Failed to load games: {error}</p>
              )}

              {/* Game Cards Row */}
              <div className="flex gap-5 scrollbar-hide flex-wrap mt-5">
              {!loading && !error && sortedGames.map((game) => (
  <GameCard3D
    key={game.id}
    game={game}
    favoriteIds={favoriteIds}
    toggleFavorite={toggleFavorite}
    onClick={() => setSelectedGame(game)}
  />
))}
              </div>
            </div>
          </main>

          {/* Right-side Filter Button + Dropdown
          <aside className="w-[260px] shrink-0 p-6 pr-0">
            <div className="relative w-full">
              <button
                type="button"
                onClick={() => setFilterOpen((v) => !v)}
                className="w-full flex items-center justify-between rounded-lg border border-[#1B1B1B] bg-[#111111] px-4 py-3 text-sm text-white hover:bg-[#151515] transition-colors"
              >
                <span className="font-medium">Filter</span>
                <ChevronDown size={16} className="text-neutral-300" />
              </button>

              {filterOpen && (
                <div className="absolute right-0 mt-2 w-full rounded-lg border border-[#1B1B1B] bg-[#111111] shadow-xl z-20 overflow-hidden"
                initial={{y: -20, opacity: 0}}
                animate={{y: 0, opacity: 1,}}
                transition={{duration: 0.2, ease: "easeOut"}}>
                  <div className="px-4 py-2 border-b border-white/5">
                    <p className="text-xs text-neutral-400">Sort games</p>
                  </div>
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSortOption('default');
                        setFilterOpen(false);
                      }}
                      className={[
                        'w-full text-left px-4 py-2 text-sm hover:bg-white/5 transition-colors',
                        sortOption === 'default' ? 'text-[#FF7021]' : 'text-neutral-200',
                      ].join(' ')}
                    >
                      Default order
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSortOption('alpha');
                        setFilterOpen(false);
                      }}
                      className={[
                        'w-full text-left px-4 py-2 text-sm hover:bg-white/5 transition-colors',
                        sortOption === 'alpha' ? 'text-[#FF7021]' : 'text-neutral-200',
                      ].join(' ')}
                    >
                      Alphabetical (A–Z)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSortOption('price-asc');
                        setFilterOpen(false);
                      }}
                      className={[
                        'w-full text-left px-4 py-2 text-sm hover:bg-white/5 transition-colors',
                        sortOption === 'price-asc' ? 'text-[#FF7021]' : 'text-neutral-200',
                      ].join(' ')}
                    >
                      Price: Low to High
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSortOption('price-desc');
                        setFilterOpen(false);
                      }}
                      className={[
                        'w-full text-left px-4 py-2 text-sm hover:bg-white/5 transition-colors',
                        sortOption === 'price-desc' ? 'text-[#FF7021]' : 'text-neutral-200',
                      ].join(' ')}
                    >
                      Price: High to Low
                    </button>
                  </div>
                </div>
              )}
            </div>
          </aside>*/}
        </div>
      </div>

      <GameDetailsModal
        open={!!selectedGame}
        game={selectedGame}
        onClose={() => setSelectedGame(null)}
        isFavorite={!!selectedGame && favoriteIds.includes(selectedGame.id)}
        onToggleFavorite={toggleFavorite}
        isPrivate={!!selectedGame && privateIds.includes(selectedGame.id)}
        onTogglePrivate={togglePrivate}
      />
    </>
  );
};

export default FigmaLayout;