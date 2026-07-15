import React, { useEffect, useState, useRef } from 'react';
import {
  Activity,
  LayoutDashboard,
  Server,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  Cpu,
  Database,
  Plus,
  User,
  ChevronRight,
  ChevronDown,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchRawApps, fetchAppDetails } from './MendixService';
import type { MendixApp } from './types';

const App: React.FC = () => {
  const [apps, setApps] = useState<MendixApp[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedApp, setSelectedApp] = useState<MendixApp | null>(null);
  const [manualAppId, setManualAppId] = useState('');
  const [showAddApp, setShowAddApp] = useState(false);
  const [showSandbox, setShowSandbox] = useState(false);
  const [statusFilters, setStatusFilters] = useState<string[]>([]);
  const [cloudFilters, setCloudFilters] = useState<string[]>([]);
  const [versionFilters, setVersionFilters] = useState<string[]>([]);

  const statusSelectRef = useRef<HTMLSelectElement>(null);
  const cloudSelectRef = useRef<HTMLSelectElement>(null);
  const versionSelectRef = useRef<HTMLSelectElement>(null);

  const loadData = async () => {
    setLoading(true);
    const rawApps = await fetchRawApps();
    setApps(rawApps as MendixApp[]);
    setLoading(false);

    // Pass 1: Core Details (Status, Version, Environments) - High Priority
    const CORE_BATCH_SIZE = 4;
    const processCoreQueue = async (remaining: any[]) => {
      if (remaining.length === 0) return;

      const batch = remaining.slice(0, CORE_BATCH_SIZE);
      const nextRemaining = remaining.slice(CORE_BATCH_SIZE);

      const detailedBatch = await Promise.all(
        batch.map(app => fetchAppDetails(app.id, app))
      );

      setApps(prevApps => {
        const newApps = [...prevApps];
        detailedBatch.forEach(detailed => {
          const idx = newApps.findIndex(a => a.id === detailed.id);
          if (idx !== -1) newApps[idx] = detailed;
        });
        return newApps;
      });

      setTimeout(() => processCoreQueue(nextRemaining), 200);
    };

    processCoreQueue(rawApps);
  };

  useEffect(() => {
    loadData();
    const autoRefreshEnabled = import.meta.env.VITE_AUTO_REFRESH_ENABLED !== 'false';
    if (autoRefreshEnabled) {
      const intervalMs = Number(import.meta.env.VITE_DATA_REFRESH_INTERVAL) || 300000;
      const interval = setInterval(loadData, intervalMs);
      return () => clearInterval(interval);
    }
  }, []);

  const uniqueCloudProviders = Array.from(new Set(apps.map(a => a.cloudProvider).filter(Boolean))) as string[];
  const uniqueVersions = Array.from(new Set(apps.map(a => a.mendixVersion).filter(Boolean))) as string[];

  const filteredApps = apps.filter(app => {
    const matchesSearch = app.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilters.length === 0 || statusFilters.includes(app.status || '');
    const matchesCloud = cloudFilters.length === 0 || cloudFilters.includes(app.cloudProvider || '');
    const matchesVersion = versionFilters.length === 0 || versionFilters.includes(app.mendixVersion || '');
    return matchesSearch && matchesStatus && matchesCloud && matchesVersion;
  });

  const mainApps = filteredApps.filter(a => !a.cloudProvider?.includes('Free') && !a.cloudProvider?.includes('Sandbox'));
  const sandboxApps = filteredApps.filter(a => a.cloudProvider?.includes('Free') || a.cloudProvider?.includes('Sandbox'));

  const stats = {
    total: apps.length,
    healthy: apps.filter(a => a.status === 'Healthy').length,
    warning: apps.filter(a => a.status === 'Warning').length,
    down: apps.filter(a => a.status === 'Down').length,
  };

  const statusBadgeStyle = (status: string): React.CSSProperties => {
    if (status === 'Healthy') return { backgroundColor: '#ecfdf5', color: '#059669', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' };
    if (status === 'Warning') return { backgroundColor: '#fffbeb', color: '#d97706', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' };
    return { backgroundColor: '#fef2f2', color: '#dc2626', padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' };
  };

  const envBadgeStyle = (status: string): React.CSSProperties => ({
    flex: 1,
    padding: '8px 4px',
    borderRadius: '10px',
    fontSize: '9px',
    fontWeight: 800,
    textAlign: 'center',
    border: '1px solid',
    cursor: 'help',
    transition: 'all 0.2s',
    position: 'relative',
    ...(status === 'Running'
      ? { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0', color: '#059669' }
      : { backgroundColor: '#f8fafc', borderColor: '#e2e8f0', color: '#94a3b8' }),
  });

  const attrIconStyle: React.CSSProperties = {
    padding: '5px',
    borderRadius: '6px',
    backgroundColor: '#f8fafc',
    color: '#94a3b8',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  };

  return (
    <div style={{ minHeight: '100vh', padding: '24px 40px' }}>
      {/* Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '48px', flexWrap: 'wrap', gap: '24px' }}>
        <div>
          <h1 className="gradient-text" style={{ fontSize: '32px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '12px' }}>
            <LayoutDashboard style={{ width: 36, height: 36 }} />
            Mendix App Monitor
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '8px', fontSize: '14px' }}>Mendix Platform SDK Integrated Dashboard</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {/* Status Multi-Select */}
          <div style={{ position: 'relative' }}>
            <div
              className="search-input"
              style={{
                padding: '10px 12px',
                width: 'auto',
                minWidth: '140px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap'
              }}
              onClick={() => statusSelectRef.current?.click()}
            >
              {statusFilters.length === 0 ? (
                <span style={{ color: 'var(--text-muted)' }}>Status: All</span>
              ) : (
                statusFilters.map(s => (
                  <span
                    key={s}
                    style={{
                      background: 'var(--primary)',
                      color: 'white',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    {s}
                    <span
                      role="button"
                      tabIndex={0}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: '2px', borderRadius: '2px' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setStatusFilters(prev => prev.filter(f => f !== s));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.stopPropagation();
                          e.preventDefault();
                          setStatusFilters(prev => prev.filter(f => f !== s));
                        }
                      }}
                    >
                      <X style={{ width: 12, height: 12, pointerEvents: 'none' }} />
                    </span>
                  </span>
                ))
              )}
            </div>
            <select
              ref={statusSelectRef}
              value=""
              onChange={e => {
                const value = e.target.value;
                if (value && !statusFilters.includes(value)) {
                  setStatusFilters(prev => [...prev, value]);
                }
              }}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                opacity: 0,
                cursor: 'pointer',
                pointerEvents: statusFilters.length > 0 ? 'none' : 'auto'
              }}
            >
              <option value="">Add status...</option>
              {['Healthy', 'Warning', 'Down', 'Checking'].filter(s => !statusFilters.includes(s)).map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Cloud Multi-Select */}
          <div style={{ position: 'relative' }}>
            <div
              className="search-input"
              style={{
                padding: '10px 12px',
                width: 'auto',
                minWidth: '140px',
                maxWidth: '200px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap'
              }}
              onClick={() => cloudSelectRef.current?.click()}
            >
              {cloudFilters.length === 0 ? (
                <span style={{ color: 'var(--text-muted)' }}>Cloud: All</span>
              ) : (
                cloudFilters.map(c => (
                  <span
                    key={c}
                    style={{
                      background: 'var(--primary)',
                      color: 'white',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    {c.length > 15 ? c.substring(0, 15) + '...' : c}
                    <span
                      role="button"
                      tabIndex={0}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: '2px', borderRadius: '2px' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setCloudFilters(prev => prev.filter(f => f !== c));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.stopPropagation();
                          e.preventDefault();
                          setCloudFilters(prev => prev.filter(f => f !== c));
                        }
                      }}
                    >
                      <X style={{ width: 12, height: 12, pointerEvents: 'none' }} />
                    </span>
                  </span>
                ))
              )}
            </div>
            <select
              ref={cloudSelectRef}
              value=""
              onChange={e => {
                const value = e.target.value;
                if (value && !cloudFilters.includes(value)) {
                  setCloudFilters(prev => [...prev, value]);
                }
              }}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                opacity: 0,
                cursor: 'pointer',
                pointerEvents: cloudFilters.length > 0 ? 'none' : 'auto'
              }}
            >
              <option value="">Add cloud...</option>
              {uniqueCloudProviders.filter(c => !cloudFilters.includes(c)).map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Version Multi-Select */}
          <div style={{ position: 'relative' }}>
            <div
              className="search-input"
              style={{
                padding: '10px 12px',
                width: 'auto',
                minWidth: '120px',
                maxWidth: '180px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap'
              }}
              onClick={() => versionSelectRef.current?.click()}
            >
              {versionFilters.length === 0 ? (
                <span style={{ color: 'var(--text-muted)' }}>Version: All</span>
              ) : (
                versionFilters.map(v => (
                  <span
                    key={v}
                    style={{
                      background: 'var(--primary)',
                      color: 'white',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    {v.length > 10 ? v.substring(0, 10) + '...' : v}
                    <span
                      role="button"
                      tabIndex={0}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: '2px', borderRadius: '2px' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setVersionFilters(prev => prev.filter(f => f !== v));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.stopPropagation();
                          e.preventDefault();
                          setVersionFilters(prev => prev.filter(f => f !== v));
                        }
                      }}
                    >
                      <X style={{ width: 12, height: 12, pointerEvents: 'none' }} />
                    </span>
                  </span>
                ))
              )}
            </div>
            <select
              ref={versionSelectRef}
              value=""
              onChange={e => {
                const value = e.target.value;
                if (value && !versionFilters.includes(value)) {
                  setVersionFilters(prev => [...prev, value]);
                }
              }}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                opacity: 0,
                cursor: 'pointer',
                pointerEvents: versionFilters.length > 0 ? 'none' : 'auto'
              }}
            >
              <option value="">Add version...</option>
              {uniqueVersions.filter(v => !versionFilters.includes(v)).map(v => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setShowAddApp(true)}
            className="tile"
            style={{ padding: '10px 20px', boxShadow: 'none', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600, color: 'var(--primary)', cursor: 'pointer', background: 'white' }}
          >
            <Plus style={{ width: 16, height: 16 }} />
            Track App ID
          </button>
          <div style={{ position: 'relative' }}>
            <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: 16, height: 16, color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Filter applications..."
              className="search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button onClick={loadData} className="btn-icon" title="Refresh Data">
            <RefreshCw style={{ width: 20, height: 20, animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          </button>
          <button
            onClick={() => {
              setStatusFilters([]);
              setCloudFilters([]);
              setVersionFilters([]);
            }}
            className="btn-icon"
            title="Clear all filters"
          >
            <X style={{ width: 20, height: 20 }} />
          </button>
        </div>
      </header>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', marginBottom: '48px' }}>
        {[
          { label: 'Total Apps', value: stats.total, icon: Server, color: 'var(--primary)', bg: 'rgba(92,47,209,0.06)' },
          { label: 'Healthy', value: stats.healthy, icon: CheckCircle2, color: '#10b981', bg: 'rgba(16,185,129,0.06)' },
          { label: 'Warnings', value: stats.warning, icon: AlertCircle, color: '#f59e0b', bg: 'rgba(245,158,11,0.06)' },
          { label: 'Critical', value: stats.down, icon: XCircle, color: '#ef4444', bg: 'rgba(239,68,68,0.06)' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="tile"
            style={{ borderColor: 'transparent' }}
          >
            <div style={{ padding: '12px', borderRadius: '12px', backgroundColor: stat.bg, marginBottom: '16px', display: 'inline-flex' }}>
              <stat.icon style={{ width: 24, height: 24, color: stat.color }} />
            </div>
            <div style={{ fontSize: '28px', fontWeight: 700, marginBottom: '4px' }}>{stat.value}</div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {!loading && apps.length > 0 && (
        <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '24px', fontStyle: 'italic' }}>
          Showing {apps.length} apps accessible via your API token. Some apps may not be visible due to token scope.
        </p>
      )}

      {/* App Grid Title */}
      <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '32px', color: '#1e293b', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ width: '4px', height: '28px', backgroundColor: 'var(--primary)', borderRadius: '999px' }} />
        Application Portfolio
      </h2>

      {/* Main Apps Grouped by Owner */}
      {(() => {
        const grouped = new Map<string, typeof mainApps>();
        mainApps.forEach(app => {
          const owner = app.owner || 'Unknown';
          if (!grouped.has(owner)) grouped.set(owner, []);
          grouped.get(owner)!.push(app);
        });
        const sortedOwners = [...grouped.keys()].sort((a, b) => a.localeCompare(b));
        return sortedOwners.map(owner => (
          <div key={owner} style={{ marginBottom: '36px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <User size={16} style={{ color: 'var(--text-muted)' }} />
              <span style={{ fontSize: '14px', fontWeight: 700, color: '#334155' }}>{owner}</span>
              <span style={{
                fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)',
                backgroundColor: '#f1f5f9', padding: '2px 8px', borderRadius: '12px'
              }}>
                {grouped.get(owner)!.length}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px' }}>
              <AnimatePresence mode='popLayout'>
                {grouped.get(owner)!.map((app, i) => (
                  <motion.div
                    layout
                    key={app.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: i * 0.05 }}
                    onClick={() => setSelectedApp(app)}
                    className="tile"
                    style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', background: 'white' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <div style={{
                          width: '40px', height: '40px', borderRadius: '10px',
                          backgroundColor: app.status === 'Healthy' ? '#ecfdf5' : '#fffbeb',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: app.status === 'Healthy' ? '#059669' : '#d97706'
                        }}>
                          <Activity size={20} />
                        </div>
                        <div>
                          <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#1e293b', marginBottom: '2px' }}>{app.name}</h3>
                          <p style={{ fontSize: '10px', color: 'var(--text-muted)', wordBreak: 'break-all', fontFamily: 'monospace' }}>{app.id}</p>
                        </div>
                      </div>
                      <div style={statusBadgeStyle(app.status)}>{app.status}</div>
                    </div>

                    <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '12px', marginTop: 'auto' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Environments</div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                        {(app.environments || []).slice(0, 3).map((env) => (
                          <motion.div
                            key={env.name}
                            whileHover={{ scale: 1.05, y: -2 }}
                            style={envBadgeStyle(env.status)}
                            title={`Version: ${env.version} • ${env.status}${env.packageName ? ` • ${env.packageName}` : ''}`}
                          >
                            <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                              {env.name}
                              {env.size && env.size !== 'Standard' && (
                                <span style={{ fontSize: '7px', fontWeight: 700, backgroundColor: '#6366f1', color: 'white', padding: '1px 4px', borderRadius: '3px', lineHeight: 1 }}>
                                  {env.size.replace(/-STANDARD/i, '')}
                                </span>
                              )}
                            </div>
                            <div style={{
                              fontSize: '8px',
                              opacity: 0.9,
                              marginTop: '4px',
                              backgroundColor: 'rgba(255,255,255,0.4)',
                              padding: '1px 4px',
                              borderRadius: '4px',
                              display: 'inline-block'
                            }}>
                              {env.version !== 'Detecting...' ? env.version : '...'}
                            </div>
                            {env.packageName && (
                              <div style={{
                                fontSize: '8px',
                                opacity: 0.85,
                                marginTop: '3px',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                maxWidth: '100%',
                                fontFamily: 'monospace',
                                fontWeight: 600
                              }}>
                                {env.packageName}
                              </div>
                            )}
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        ));
      })()}

      {/* Sandbox Apps Section */}
      {sandboxApps.length > 0 && (
        <div style={{ marginTop: '48px', borderTop: '1px solid #e2e8f0', paddingTop: '24px' }}>
          <button
            onClick={() => setShowSandbox(!showSandbox)}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              background: 'none', border: 'none', cursor: 'pointer',
              fontSize: '16px', fontWeight: 700, color: '#64748b'
            }}
          >
            {showSandbox ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
            Sandbox / Free Apps ({sandboxApps.length})
          </button>

          <AnimatePresence>
            {showSandbox && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                style={{ overflow: 'hidden' }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', marginTop: '24px' }}>
                  {sandboxApps.map((app) => (
                    <motion.div
                      key={app.id}
                      onClick={() => setSelectedApp(app)}
                      className="tile"
                      style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', background: 'white', opacity: 0.8 }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                        <div>
                          <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#1e293b' }}>{app.name}</h3>
                          <p style={{ fontSize: '10px', color: 'var(--text-muted)', wordBreak: 'break-all', fontFamily: 'monospace' }}>{app.id}</p>
                        </div>
                        <div style={statusBadgeStyle(app.status)}>{app.status}</div>
                      </div>
                      <div style={{ fontSize: '11px', color: '#64748b' }}>
                        Type: {app.cloudProvider}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Add App Modal */}
      <AnimatePresence>
        {showAddApp && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddApp(false)}
              style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(4px)' }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="tile"
              style={{ maxWidth: '448px', width: '100%', padding: '32px', position: 'relative', zIndex: 10, border: 'none', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', background: 'white' }}
            >
              <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '16px', color: '#1e293b' }}>Track New App</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '32px' }}>Enter a Mendix Project ID to monitor its specific status.</p>

              <div style={{ marginBottom: '40px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '0.1em' }}>Project ID</label>
                <input
                  type="text"
                  value={manualAppId}
                  onChange={(e) => setManualAppId(e.target.value)}
                  placeholder="e.g. 5c2fd592-5a20-4fa0-aedf..."
                  className="search-input"
                  style={{ paddingLeft: '16px', borderRadius: '12px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '16px' }}>
                <button
                  onClick={() => {
                    if (manualAppId.trim()) {
                      setApps(prev => [...prev, {
                        id: manualAppId.trim(),
                        name: 'Authenticating...',
                        status: 'Checking',
                        lastDeploy: 'Just now',
                        mendixVersion: '',
                        runtimeVersion: '',
                        cloudProvider: 'Checking...',
                        owner: 'Checking...'
                      }]);
                      setManualAppId('');
                      setShowAddApp(false);
                    }
                  }}
                  style={{ flex: 1, padding: '16px', backgroundColor: 'var(--primary)', borderRadius: '12px', fontWeight: 700, color: 'white', border: 'none', cursor: 'pointer', fontSize: '14px' }}
                >
                  Start Tracking
                </button>
                <button
                  onClick={() => setShowAddApp(false)}
                  style={{ padding: '16px 24px', border: '1px solid #e2e8f0', borderRadius: '12px', fontWeight: 700, color: '#64748b', background: 'white', cursor: 'pointer', fontSize: '14px' }}
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* App Detail Modal */}
      <AnimatePresence>
        {selectedApp && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedApp(null)}
              style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(15,23,42,0.4)', backdropFilter: 'blur(4px)' }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="tile"
              style={{ maxWidth: '672px', width: '100%', padding: '40px', position: 'relative', zIndex: 10, border: 'none', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', background: 'white' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '40px' }}>
                <div>
                  <h2 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '8px', color: '#1e293b', letterSpacing: '-0.01em' }}>{selectedApp.name}</h2>
                  <p style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: '13px', opacity: 0.6 }}>Application ID: {selectedApp.id}</p>
                </div>
                <button onClick={() => setSelectedApp(null)} className="btn-icon" style={{ borderRadius: '12px' }}>
                  <XCircle style={{ width: 24, height: 24 }} />
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '40px' }}>
                <div className="tile" style={{ backgroundColor: '#f8fafc', border: 'none', boxShadow: 'none', padding: '20px', display: 'flex', alignItems: 'center', gap: '20px', borderRadius: '16px' }}>
                  <div style={{ padding: '14px', borderRadius: '12px', backgroundColor: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                    <Cpu style={{ width: 24, height: 24, color: 'var(--primary)' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.1em' }}>Resource Node</div>
                    <div style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b' }}>Production [M]</div>
                  </div>
                </div>
                <div className="tile" style={{ backgroundColor: '#f8fafc', border: 'none', boxShadow: 'none', padding: '20px', display: 'flex', alignItems: 'center', gap: '20px', borderRadius: '16px' }}>
                  <div style={{ padding: '14px', borderRadius: '12px', backgroundColor: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                    <Database style={{ width: 24, height: 24, color: '#10b981' }} />
                  </div>
                  <div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.1em' }}>Database Engine</div>
                    <div style={{ fontSize: '18px', fontWeight: 700, color: '#1e293b' }}>PostgreSQL Cloud</div>
                  </div>
                </div>
              </div>

              <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px', color: '#1e293b' }}>
                <Server style={{ width: 24, height: 24, color: 'var(--primary)' }} />
                Provisioning Status
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {(selectedApp.environments || []).map(env => (
                  <div key={env.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px', borderRadius: '16px', backgroundColor: 'white', border: '2px solid #f1f5f9' }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 700, color: '#1e293b' }}>
                        {env.name}
                        {env.size && <span style={{ marginLeft: '8px', fontSize: '11px', fontWeight: 600, color: 'var(--primary)', backgroundColor: '#f5f3ff', padding: '2px 8px', borderRadius: '4px' }}>{env.size}</span>}
                      </span>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', marginTop: '2px' }}>Runtime: {env.version && env.version !== 'N/A' ? env.version : 'Unknown'}</span>
                      {env.packageName && <span style={{ fontSize: '10px', color: '#64748b', marginTop: '2px', fontFamily: 'monospace' }}>{env.packageName}</span>}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px', fontSize: '14px' }}>
                      <span style={{ color: 'var(--text-muted)', padding: '4px 12px', borderRadius: '999px', backgroundColor: '#f8fafc', fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{env.status}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: env.status === 'Running' ? '#10b981' : '#94a3b8' }}>
                        {env.status === 'Running' ? <CheckCircle2 style={{ width: 20, height: 20 }} /> : <AlertCircle style={{ width: 20, height: 20 }} />}
                        {env.status === 'Running' ? 'Healthy' : 'Offline'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '40px', paddingTop: '40px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '24px' }}>
                <button
                  onClick={() => window.open(`https://sprintr.home.mendix.com/link/project/${selectedApp.id}`, '_blank')}
                  style={{ flex: 1, padding: '16px', borderRadius: '16px', backgroundColor: 'var(--primary)', color: 'white', border: 'none', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', cursor: 'pointer', fontSize: '14px', boxShadow: '0 10px 15px -3px rgba(92,47,209,0.2)' }}
                >
                  <LayoutDashboard style={{ width: 20, height: 20 }} />
                  Open Management Console
                </button>
                <button style={{ padding: '16px 32px', borderRadius: '16px', border: '2px solid #f1f5f9', fontWeight: 700, color: '#475569', background: 'white', cursor: 'pointer', fontSize: '14px' }}>
                  Diagnostic Logs
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer style={{ marginTop: '128px', paddingTop: '64px', borderTop: '1px solid #e2e8f0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px', paddingBottom: '64px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', marginBottom: '16px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#94a3b8' }}>
          <Server style={{ width: 16, height: 16, color: 'var(--primary)' }} />
          Mendix Ops Portfolio
        </div>
        <p className="opacity-50">&copy; 2026 Enterprise Distributed Monitoring. Secured via PAT.</p>
      </footer>
    </div>
  );
};

export default App;
