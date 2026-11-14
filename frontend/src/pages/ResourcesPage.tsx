import { useState, useEffect } from 'react';
import { Library, Search, ExternalLink, BookOpen, Video, FileText, Link2, Star } from 'lucide-react';
import { apiClient } from '../services/api';
import type { Resource } from '../types';
import { RESOURCE_CATEGORIES } from '../constants';
import EmptyState from '../components/common/EmptyState';
import SkeletonLoader from '../components/common/SkeletonLoader';

const TYPE_ICONS: Record<string, React.ElementType> = { ARTICLE: BookOpen, VIDEO: Video, PDF: FileText, LINK: Link2, TOOL: Star };

const ResourcesPage = () => {
  const [resources, setResources] = useState<Resource[]>([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiClient.get<{ content?: unknown[]; data?: unknown[] }>('/resources')
      .then(res => {
        const raw = res.content ?? res.data ?? [];
        if (!Array.isArray(raw) || raw.length === 0) return;
        const normalised: Resource[] = (raw as Record<string, unknown>[]).map(r => ({
          id: String(r.id ?? ''),
          title: String(r.title ?? ''),
          description: String(r.description ?? ''),
          category: String(r.category ?? ''),
          resourceType: String(r.type ?? r.resourceType ?? 'ARTICLE') as Resource['resourceType'],
          contentUrl: String(r.url ?? r.contentUrl ?? '#'),
          viewCount: Number(r.viewCount ?? 0),
          isFeatured: Boolean(r.featured ?? r.isFeatured ?? false),
          createdAt: String(r.createdAt ?? new Date().toISOString()),
          updatedAt: String(r.updatedAt ?? new Date().toISOString()),
        }));
        setResources(normalised);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = resources.filter(r =>
    (!search || r.title.toLowerCase().includes(search.toLowerCase()) || r.description.toLowerCase().includes(search.toLowerCase())) &&
    (activeCategory === 'all' || r.category === activeCategory)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-bold text-slate-800 dark:text-[#EDEDE8] flex items-center gap-3">
          <Library size={26} className="text-[#2E5A44] dark:text-[#528D6D]" /> Resource Sanctuary
        </h1>
        <p className="text-xs text-slate-500 dark:text-[#94A39A] mt-1">
          Evidence-based articles, guided mindfulness videos, and coping toolkits.
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#7A8A82]" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search mindfulness practices, sleep, stress coping tools…"
          className="w-full bg-white dark:bg-[#18201D] border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] rounded-xl pl-11 pr-4 py-3 text-sm text-slate-800 dark:text-[#EDEDE8] placeholder:text-slate-400 dark:placeholder:text-[#586860] focus:outline-none focus:border-[#2E5A44] dark:focus:border-[#528D6D] transition-colors shadow-xs"
        />
      </div>

      {/* Categories */}
      <div className="flex gap-2 flex-wrap">
        {[{ id: 'all', label: 'All Guides' }, ...RESOURCE_CATEGORIES].map(({ id, label }) => {
          const active = activeCategory === id;
          return (
            <button
              key={id}
              onClick={() => setActiveCategory(id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors border min-h-[34px] ${
                active
                  ? 'bg-[#2E5A44] text-white border-[#2E5A44] dark:bg-[#528D6D] dark:border-[#528D6D]'
                  : 'bg-white dark:bg-[#18201D] border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] text-slate-600 dark:text-[#94A39A] hover:border-[#2E5A44]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="bg-white dark:bg-[#18201D] rounded-2xl p-6 border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.06)] space-y-3">
              <SkeletonLoader width="60px" height="18px" rounded="rounded-full" />
              <SkeletonLoader width="80%" height="20px" rounded="rounded-md" />
              <SkeletonLoader width="100%" height="14px" rounded="rounded-md" />
              <SkeletonLoader width="40%" height="12px" rounded="rounded-md" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {filtered.filter(r => r.isFeatured).length > 0 && (
            <section>
              <h2 className="text-sm font-serif font-bold text-slate-700 dark:text-[#EDEDE8] mb-3 flex items-center gap-1.5">
                <Star size={15} className="text-[#C28E3A] fill-[#C28E3A]" /> Featured Reflections
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.filter(r => r.isFeatured).map(r => <ResourceCard key={r.id} resource={r} />)}
              </div>
            </section>
          )}

          {filtered.filter(r => !r.isFeatured).length > 0 && (
            <section className="pt-2">
              <h2 className="text-sm font-serif font-bold text-slate-700 dark:text-[#EDEDE8] mb-3">All Resources</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.filter(r => !r.isFeatured).map(r => <ResourceCard key={r.id} resource={r} />)}
              </div>
            </section>
          )}

          {filtered.length === 0 && (
            <EmptyState
              icon={Library}
              title="No resources found"
              description="No wellness guides match your current filter or search criteria."
              actionLabel="Clear Filters"
              onAction={() => { setSearch(''); setActiveCategory('all'); }}
            />
          )}
        </>
      )}
    </div>
  );
};

const ResourceCard = ({ resource }: { resource: Resource }) => {
  const Icon = TYPE_ICONS[resource.resourceType] ?? BookOpen;
  return (
    <a
      href={resource.contentUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="bg-white dark:bg-[#18201D] rounded-2xl p-5 border border-[rgba(0,0,0,0.08)] dark:border-[rgba(255,255,255,0.08)] hover:border-[#2E5A44] dark:hover:border-[#528D6D] hover:shadow-xs transition-all group flex flex-col min-h-[170px]"
    >
      <div className="flex items-start justify-between mb-2.5">
        <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-[#2E5A44]/10 dark:bg-[#528D6D]/15 text-[#2E5A44] dark:text-[#528D6D]">
          <Icon size={11} /> {resource.resourceType}
        </span>
        <ExternalLink size={13} className="text-slate-300 dark:text-[#586860] group-hover:text-[#2E5A44] dark:group-hover:text-[#528D6D] transition-colors" />
      </div>
      <h3 className="font-semibold text-sm text-slate-800 dark:text-[#EDEDE8] mb-1.5 group-hover:text-[#2E5A44] dark:group-hover:text-[#528D6D] transition-colors leading-snug">
        {resource.title}
      </h3>
      <p className="text-xs text-slate-500 dark:text-[#94A39A] flex-1 leading-relaxed line-clamp-3">
        {resource.description}
      </p>
      <p className="text-[10px] text-slate-400 dark:text-[#7A8A82] mt-3">
        {resource.viewCount.toLocaleString()} student reads
      </p>
    </a>
  );
};

export default ResourcesPage;
