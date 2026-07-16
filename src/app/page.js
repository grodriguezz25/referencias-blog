"use client";
import { useState, useEffect, useMemo } from 'react';

// Star Rating Component
const StarRating = ({ rating, onChange }) => {
  return (
    <div style={{ display: 'flex', gap: '0.2rem', cursor: 'pointer' }}>
      {[1, 2, 3, 4, 5].map(star => (
        <span 
          key={star} 
          onClick={(e) => {
            e.stopPropagation();
            onChange(star);
          }}
          style={{
            fontSize: '1.25rem',
            color: star <= rating ? '#F59E0B' : 'rgba(255, 255, 255, 0.2)',
            transition: 'color 0.2s',
          }}
        >
          ★
        </span>
      ))}
    </div>
  );
};

export default function Home() {
  const [activeTab, setActiveTab] = useState('feed'); // 'feed', 'saved', or 'summaries'
  
  const [feeds, setFeeds] = useState([]); 
  const [feedRatings, setFeedRatings] = useState({}); 

  const [references, setReferences] = useState([]);
  const [summaries, setSummaries] = useState([]);
  
  const [loadingFeeds, setLoadingFeeds] = useState(false);
  const [loadingRefs, setLoadingRefs] = useState(true);
  const [loadingSummaries, setLoadingSummaries] = useState(false);

  // Filters for Saved Tab
  const [sourceFilter, setSourceFilter] = useState('');
  const [minRatingFilter, setMinRatingFilter] = useState(0);

  // Filters for Feed Tab
  const [feedSearch, setFeedSearch] = useState('');

  // Forms
  const [showManualForm, setShowManualForm] = useState(false);
  const [showSourceForm, setShowSourceForm] = useState(false);
  
  const [manualTitle, setManualTitle] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [manualSource, setManualSource] = useState('');
  const [manualSummary, setManualSummary] = useState('');

  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');

  const [sources, setSources] = useState([]);
  const [showManageSources, setShowManageSources] = useState(false);

  // AI Summary Selection
  const [selectedRefs, setSelectedRefs] = useState(new Set());
  const [summaryTitle, setSummaryTitle] = useState('');
  const [generating, setGenerating] = useState(false);

  const fetchReferences = async () => {
    setLoadingRefs(true);
    try {
      const res = await fetch('/api/references');
      const json = await res.json();
      if (json.success) setReferences(json.data);
    } catch (e) {
      console.error(e);
    }
    setLoadingRefs(false);
  };

  const fetchSummaries = async () => {
    setLoadingSummaries(true);
    try {
      const res = await fetch('/api/drafts');
      const json = await res.json();
      if (json.success) setSummaries(json.data);
    } catch (e) {
      console.error(e);
    }
    setLoadingSummaries(false);
  };

  const syncFeeds = async () => {
    setLoadingFeeds(true);
    setActiveTab('feed');
    try {
      const res = await fetch('/api/feeds');
      const json = await res.json();
      if (json.success) {
        setFeeds(json.data);
        setFeedRatings({}); 
      }
    } catch (e) {
      console.error(e);
    }
    setLoadingFeeds(false);
  };

  const fetchSources = async () => {
    try {
      const res = await fetch('/api/sources');
      const json = await res.json();
      if (json.success) setSources(json.data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchReferences();
    fetchSummaries();
    fetchSources();
    syncFeeds();
  }, []);

  const saveFeedItem = async (item) => {
    const localRating = feedRatings[item.id] || 0;
    try {
      const res = await fetch('/api/references', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: item.title,
          url: item.url,
          source: item.source,
          summary: item.summary,
          pubDate: item.pubDate,
          rating: localRating
        })
      });
      const json = await res.json();
      if (json.success) {
        setFeeds(prev => prev.filter(f => f.id !== item.id));
        fetchReferences();
      } else {
        alert(json.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const ignoreFeedItem = async (item) => {
    try {
      const res = await fetch('/api/references', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: item.title,
          url: item.url,
          source: item.source,
          summary: item.summary,
          pubDate: item.pubDate,
          rating: -1 
        })
      });
      const json = await res.json();
      if (json.success) {
        setFeeds(prev => prev.filter(f => f.id !== item.id));
      } else {
        alert(json.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSavedRatingChange = async (id, newRating) => {
    setReferences(prev => prev.map(ref => ref.id === id ? { ...ref, rating: newRating } : ref));
    try {
      await fetch('/api/references', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, rating: newRating })
      });
    } catch (e) {
      console.error(e);
      fetchReferences(); 
    }
  };

  const deleteReference = async (id) => {
    if(!confirm("¿Estás seguro de eliminar esta referencia de la base de datos?")) return;
    try {
      await fetch(`/api/references?id=${id}`, { method: 'DELETE' });
      fetchReferences();
      // Remove from selection if selected
      if (selectedRefs.has(id)) {
        const newSet = new Set(selectedRefs);
        newSet.delete(id);
        setSelectedRefs(newSet);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteSummary = async (id) => {
    if(!confirm("¿Estás seguro de eliminar este resumen?")) return;
    try {
      await fetch(`/api/drafts?id=${id}`, { method: 'DELETE' });
      fetchSummaries();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCopySummary = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      alert("¡Resumen copiado al portapapeles!");
    } catch (e) {
      alert("Error al copiar al portapapeles.");
    }
  };

  const handleAddManualReference = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/references', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: manualTitle,
          url: manualUrl,
          source: manualSource || 'Manual',
          summary: manualSummary,
          rating: 0
        })
      });
      const json = await res.json();
      if (!json.success) {
        alert(json.error);
      } else {
        setManualTitle('');
        setManualUrl('');
        setManualSource('');
        setManualSummary('');
        setShowManualForm(false);
        fetchReferences();
        setActiveTab('saved'); 
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddSource = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/feeds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: sourceName, url: sourceUrl })
      });
      const json = await res.json();
      if (!json.success) {
        alert(json.error);
      } else {
        alert("Fuente RSS añadida exitosamente. Haz clic en 'Buscar Nuevas Noticias' para leerla.");
        setSourceName('');
        setSourceUrl('');
        setShowSourceForm(false);
        fetchSources();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteSource = async (id) => {
    if(!confirm("¿Estás seguro de eliminar esta fuente RSS? Dejarás de recibir sus noticias.")) return;
    try {
      await fetch(`/api/sources?id=${id}`, { method: 'DELETE' });
      fetchSources();
      syncFeeds();
    } catch (e) {
      console.error(e);
    }
  };

  const handleGenerateSummary = async (e) => {
    e.preventDefault();
    if (selectedRefs.size === 0) return alert('Debes seleccionar al menos una noticia.');
    
    setGenerating(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceIds: Array.from(selectedRefs),
          title: summaryTitle
        })
      });
      const json = await res.json();
      if (!json.success) {
        alert(json.error);
      } else {
        alert("Resumen generado exitosamente.");
        setSummaryTitle('');
        setSelectedRefs(new Set());
        fetchSummaries();
        setActiveTab('summaries');
      }
    } catch (err) {
      console.error(err);
      alert("Error al contactar con la API.");
    }
    setGenerating(false);
  };

  const toggleSelection = (id) => {
    const newSet = new Set(selectedRefs);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedRefs(newSet);
  };

  // Derived state for filters
  const uniqueSources = useMemo(() => {
    const sources = new Set(references.map(r => r.source));
    return Array.from(sources).sort();
  }, [references]);

  const filteredFeeds = useMemo(() => {
    return feeds.filter(item => {
      if (!feedSearch) return true;
      const term = feedSearch.toLowerCase();
      return item.title.toLowerCase().includes(term) || (item.summary || '').toLowerCase().includes(term);
    });
  }, [feeds, feedSearch]);

  const filteredReferences = useMemo(() => {
    return references.filter(ref => {
      const matchSource = sourceFilter ? ref.source === sourceFilter : true;
      const matchRating = ref.rating >= minRatingFilter;
      return matchSource && matchRating;
    });
  }, [references, sourceFilter, minRatingFilter]);

  return (
    <>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1>Central de Referencias</h1>
          <p style={{ marginTop: '0.5rem', fontSize: '1.1rem' }}>Descubre, filtra y resume tus noticias con IA.</p>
        </div>
        <button className="btn btn-primary" onClick={syncFeeds} disabled={loadingFeeds}>
          {loadingFeeds ? "Buscando..." : "↻ Buscar Nuevas Noticias"}
        </button>
      </header>

      {/* Acciones Rápidas */}
      <section style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
        <button className="btn btn-secondary" onClick={() => setShowManualForm(!showManualForm)}>
          {showManualForm ? "Cancelar enlace manual" : "+ Añadir Enlace Manual"}
        </button>
        <button className="btn btn-secondary" onClick={() => setShowSourceForm(!showSourceForm)}>
          {showSourceForm ? "Cancelar nueva fuente RSS" : "+ Añadir Fuente RSS"}
        </button>
        <button className="btn btn-secondary" onClick={() => setShowManageSources(!showManageSources)}>
          {showManageSources ? "Cerrar gestión de fuentes" : "⚙️ Gestionar Fuentes RSS"}
        </button>
      </section>

      {showManualForm && (
        <form onSubmit={handleAddManualReference} className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3>Añadir Enlace Manual</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <input required placeholder="Título" value={manualTitle} onChange={e => setManualTitle(e.target.value)} />
            <input required type="url" placeholder="URL (Enlace)" value={manualUrl} onChange={e => setManualUrl(e.target.value)} />
            <input placeholder="Fuente (ej. Mi Blog)" value={manualSource} onChange={e => setManualSource(e.target.value)} />
            <input placeholder="Resumen corto (opcional)" value={manualSummary} onChange={e => setManualSummary(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: 'fit-content' }}>Guardar Referencia</button>
        </form>
      )}

      {showSourceForm && (
        <form onSubmit={handleAddSource} className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3>Añadir Nueva Fuente RSS</h3>
          <div style={{ display: 'flex', gap: '1rem' }}>
            <input required placeholder="Nombre (ej. TechCrunch)" value={sourceName} onChange={e => setSourceName(e.target.value)} style={{ flex: 1 }} />
            <input required type="url" placeholder="URL del RSS (ej. https://.../feed)" value={sourceUrl} onChange={e => setSourceUrl(e.target.value)} style={{ flex: 2 }} />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: 'fit-content' }}>Guardar Fuente</button>
        </form>
      )}

      {showManageSources && (
        <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Tus Fuentes RSS Activas</h3>
          {sources.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)' }}>No tienes fuentes RSS registradas.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {sources.map(src => (
                <div key={src.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0,0,0,0.3)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--panel-border)' }}>
                  <div>
                    <div style={{ fontWeight: 'bold' }}>{src.name}</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{src.url}</div>
                  </div>
                  <button onClick={() => deleteSource(src.id)} className="btn btn-secondary" style={{ color: 'var(--danger-color)', padding: '0.5rem' }}>
                    Eliminar
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tabs UI */}
      <section style={{ display: 'flex', gap: '2rem', borderBottom: '1px solid var(--panel-border)', marginBottom: '2rem', paddingBottom: '0.5rem' }}>
        <button 
          style={{ 
            background: 'none', border: 'none', color: activeTab === 'feed' ? 'var(--text-primary)' : 'var(--text-secondary)', 
            fontSize: '1.25rem', fontFamily: 'var(--font-display)', fontWeight: 600, cursor: 'pointer',
            borderBottom: activeTab === 'feed' ? '2px solid #FF3366' : '2px solid transparent', paddingBottom: '0.5rem',
            transition: 'all 0.2s'
          }}
          onClick={() => setActiveTab('feed')}
        >
          Descubrir ({feeds.length})
        </button>
        <button 
          style={{ 
            background: 'none', border: 'none', color: activeTab === 'saved' ? 'var(--text-primary)' : 'var(--text-secondary)', 
            fontSize: '1.25rem', fontFamily: 'var(--font-display)', fontWeight: 600, cursor: 'pointer',
            borderBottom: activeTab === 'saved' ? '2px solid #3B82F6' : '2px solid transparent', paddingBottom: '0.5rem',
            transition: 'all 0.2s'
          }}
          onClick={() => setActiveTab('saved')}
        >
          Mis Referencias ({references.length})
        </button>
        <button 
          style={{ 
            background: 'none', border: 'none', color: activeTab === 'summaries' ? 'var(--text-primary)' : 'var(--text-secondary)', 
            fontSize: '1.25rem', fontFamily: 'var(--font-display)', fontWeight: 600, cursor: 'pointer',
            borderBottom: activeTab === 'summaries' ? '2px solid #10B981' : '2px solid transparent', paddingBottom: '0.5rem',
            transition: 'all 0.2s'
          }}
          onClick={() => { setActiveTab('summaries'); fetchSummaries(); }}
        >
          Mis Resúmenes ({summaries.length})
        </button>
      </section>

      {/* TAB: FEED (Unsaved) */}
      {activeTab === 'feed' && (
        <section>
          {feeds.length > 0 && (
            <div className="glass-panel" style={{ padding: '1rem 1.5rem', marginBottom: '2rem', display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.4)' }}>
              <input 
                placeholder="🔍 Buscar noticias por palabras clave (título o resumen)..." 
                value={feedSearch} 
                onChange={e => setFeedSearch(e.target.value)}
                style={{ width: '100%', background: 'rgba(255,255,255,0.1)', border: '1px solid var(--panel-border)', borderRadius: '8px', padding: '0.8rem', color: 'white' }}
              />
            </div>
          )}

          {feeds.length === 0 && !loadingFeeds && (
            <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <h3>Estás al día</h3>
              <p>No hay noticias nuevas en tus fuentes RSS en este momento.</p>
            </div>
          )}
          {loadingFeeds && <p>Buscando noticias...</p>}
          {filteredFeeds.length === 0 && !loadingFeeds && feeds.length > 0 && (
            <p style={{ color: 'var(--text-secondary)' }}>No se encontraron noticias que coincidan con tu búsqueda.</p>
          )}
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
            {filteredFeeds.map((item) => {
              const currentRating = feedRatings[item.id] || 0;
              return (
                <div key={item.id} className="card glass-panel" style={{ background: 'rgba(0,0,0,0.2)' }}>
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className="card-title">{item.title}</a>
                  
                  <div className="card-meta" style={{ marginTop: '0.5rem' }}>
                    <span className="card-source">{item.source}</span>
                    <span>{new Date(item.pubDate).toLocaleDateString()}</span>
                  </div>
                  
                  {item.summary && (
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0.5rem 0 1rem 0', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {item.summary}
                    </p>
                  )}
                  
                  <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--panel-border)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Califica antes de guardar:</span>
                      <StarRating rating={currentRating} onChange={(val) => setFeedRatings(prev => ({...prev, [item.id]: val}))} />
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn btn-primary" style={{ flex: 1, padding: '0.5rem' }} onClick={() => saveFeedItem(item)}>
                        Guardar
                      </button>
                      <button className="btn btn-secondary" style={{ padding: '0.5rem', color: 'var(--danger-color)' }} onClick={() => ignoreFeedItem(item)}>
                        Ignorar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB: SAVED */}
      {activeTab === 'saved' && (
        <section>
          {/* Action Bar for AI Summary generation (only visible if items are selected) */}
          {selectedRefs.size > 0 && (
            <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem', background: 'rgba(16, 185, 129, 0.1)', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
              <div style={{ fontWeight: 600 }}>
                {selectedRefs.size} noticias seleccionadas
              </div>
              <form onSubmit={handleGenerateSummary} style={{ display: 'flex', gap: '1rem', flex: 1 }}>
                <input 
                  required 
                  placeholder="Título para el nuevo resumen..." 
                  value={summaryTitle} 
                  onChange={e => setSummaryTitle(e.target.value)} 
                  style={{ flex: 1, background: 'rgba(0,0,0,0.5)' }} 
                />
                <button type="submit" className="btn btn-primary" disabled={generating} style={{ background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)' }}>
                  {generating ? 'Generando...' : '✨ Generar Resumen con IA'}
                </button>
              </form>
            </div>
          )}

          {/* Barra de Filtros */}
          <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem', display: 'flex', gap: '2rem', alignItems: 'center', background: 'rgba(0,0,0,0.4)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <label style={{ fontWeight: 600 }}>Filtrar por Fuente:</label>
              <select 
                value={sourceFilter} 
                onChange={(e) => setSourceFilter(e.target.value)}
                style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid var(--panel-border)' }}
              >
                <option value="">Todas las fuentes</option>
                {uniqueSources.map(source => (
                  <option key={source} value={source}>{source}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <label style={{ fontWeight: 600 }}>Estrellas (Mínimo):</label>
              <select 
                value={minRatingFilter} 
                onChange={(e) => setMinRatingFilter(Number(e.target.value))}
                style={{ padding: '0.5rem', borderRadius: '8px', background: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid var(--panel-border)' }}
              >
                <option value="0">Todas (0+)</option>
                <option value="1">1 Estrella o más</option>
                <option value="2">2 Estrellas o más</option>
                <option value="3">3 Estrellas o más</option>
                <option value="4">4 Estrellas o más</option>
                <option value="5">Solo 5 Estrellas</option>
              </select>
            </div>
            
            <div style={{ marginLeft: 'auto', fontWeight: 600, color: 'var(--text-secondary)' }}>
              {filteredReferences.length} guardadas
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
            {loadingRefs && <p>Cargando base de datos...</p>}
            {!loadingRefs && filteredReferences.length === 0 && <p>No hay referencias que coincidan con los filtros.</p>}
            
            {!loadingRefs && filteredReferences.map((ref) => {
              const isSelected = selectedRefs.has(ref.id);
              return (
                <div 
                  key={ref.id} 
                  className="card glass-panel" 
                  onClick={() => toggleSelection(ref.id)}
                  style={{ 
                    background: isSelected ? 'rgba(59, 130, 246, 0.15)' : 'rgba(0,0,0,0.2)',
                    borderColor: isSelected ? 'rgba(59, 130, 246, 0.5)' : 'var(--panel-border)',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', flex: 1 }}>
                      <input 
                        type="checkbox" 
                        checked={isSelected} 
                        readOnly
                        style={{ width: '1.25rem', height: '1.25rem', marginTop: '0.25rem', cursor: 'pointer' }}
                      />
                      <a href={ref.url} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="card-title" style={{ flex: 1 }}>
                        {ref.title}
                      </a>
                    </div>
                    
                    <button 
                      onClick={(e) => { e.stopPropagation(); deleteReference(ref.id); }}
                      style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1.2rem', padding: '0 0.5rem' }}
                      title="Eliminar de base de datos"
                    >
                      ×
                    </button>
                  </div>
                  
                  <div className="card-meta" style={{ marginTop: '0.5rem', paddingLeft: '2rem' }}>
                    <span className="card-source">{ref.source}</span>
                    <span>{ref.pubDate ? new Date(ref.pubDate).toLocaleDateString() : 'Manual'}</span>
                  </div>
                  
                  {ref.summary && (
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0.5rem 0 1rem 2rem', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {ref.summary}
                    </p>
                  )}
                  
                  <div style={{ marginTop: 'auto', paddingTop: '1rem', paddingLeft: '2rem', borderTop: '1px solid var(--panel-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Ranking:</span>
                    <StarRating rating={ref.rating} onChange={(val) => handleSavedRatingChange(ref.id, val)} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB: SUMMARIES */}
      {activeTab === 'summaries' && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {loadingSummaries && <p>Cargando resúmenes...</p>}
          {!loadingSummaries && summaries.length === 0 && (
            <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <h3>Aún no tienes resúmenes</h3>
              <p>Ve a la pestaña "Mis Referencias", selecciona varias noticias y haz clic en "Generar Resumen".</p>
            </div>
          )}

          {summaries.map(summary => (
            <div key={summary.id} className="glass-panel" style={{ padding: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', borderBottom: '1px solid var(--panel-border)', paddingBottom: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem', color: 'white' }}>{summary.title}</h2>
                  <span className="card-meta">{new Date(summary.date_created).toLocaleDateString()} a las {new Date(summary.date_created).toLocaleTimeString()}</span>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button 
                    onClick={() => handleCopySummary(summary.content)}
                    className="btn btn-primary" 
                    style={{ padding: '0.5rem 1rem' }}
                  >
                    Copiar Resumen
                  </button>
                  <button 
                    onClick={() => deleteSummary(summary.id)}
                    className="btn btn-secondary" 
                    style={{ color: 'var(--danger-color)', padding: '0.5rem 1rem' }}
                  >
                    Eliminar
                  </button>
                </div>
              </div>
              <div style={{ color: 'var(--text-primary)', lineHeight: '1.8', fontSize: '1.05rem', whiteSpace: 'pre-wrap' }}>
                {summary.content}
              </div>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
