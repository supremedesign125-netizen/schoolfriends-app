import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, GraduationCap, Loader2, MapPin, Plus, Search, X } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import { BRAND_ASSETS } from '../config/brand';
import { SENEGAL_REGIONS } from '../config/senegal';
import { isSupabaseConfigured } from '../configuration/supabase';
import { supabaseSocialService } from '../services';
import { AuthSessionUser, FutureSchoolItem, SenegalRegionId, UserProfile } from '../types';

interface FutureSchoolPageProps {
  profile?: UserProfile;
  authUser?: AuthSessionUser | null;
}

export const FutureSchoolPage: React.FC<FutureSchoolPageProps> = ({ profile, authUser }) => {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<FutureSchoolItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [schoolName, setSchoolName] = useState('');
  const [region, setRegion] = useState<SenegalRegionId>(profile?.regionId ?? 'dakar');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const loadFutureSchools = useCallback(async () => {
    setLoading(true);
    const res = await supabaseSocialService.listFutureSchools();
    setLoading(false);
    if (!res.ok) {
      setErrorMessage(res.errorMessage ?? 'Impossible de charger les futurs établissements.');
      return;
    }
    setItems(res.data ?? []);
  }, []);

  useEffect(() => {
    void loadFutureSchools();
  }, [loadFutureSchools, authUser?.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (item) =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.regionName.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q)
    );
  }, [items, query]);

  const handleToggleJoin = async (item: FutureSchoolItem) => {
    setErrorMessage('');
    if (!isSupabaseConfigured || !authUser) {
      setErrorMessage(
        !isSupabaseConfigured
          ? 'Configuration Supabase en attente : l’adhésion aux groupes d’orientation nécessite Supabase.'
          : 'Connecte-toi pour rejoindre ce groupe d’orientation.'
      );
      return;
    }

    setBusyId(item.id);
    const res = await supabaseSocialService.toggleJoinGroup(item.id, item.joined);
    setBusyId(null);

    if (!res.ok) {
      setErrorMessage(res.errorMessage ?? 'Impossible de mettre à jour ton adhésion.');
      return;
    }

    setItems((prev) =>
      prev.map((entry) =>
        entry.id === item.id
          ? {
              ...entry,
              joined: !entry.joined,
              interestedCount: entry.joined
                ? Math.max(0, entry.interestedCount - 1)
                : entry.interestedCount + 1,
            }
          : entry
      )
    );
  };

  const handleCreateFutureSchoolGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!isSupabaseConfigured || !authUser) {
      setErrorMessage(
        !isSupabaseConfigured
          ? 'Configuration Supabase en attente : la création de groupe nécessite Supabase.'
          : 'Connecte-toi pour proposer un futur établissement.'
      );
      return;
    }

    if (!schoolName.trim()) return;

    setCreating(true);
    const res = await supabaseSocialService.createGroup({
      name: `Futurs élèves · ${schoolName.trim()}`,
      description:
        description.trim() ||
        `Rencontre des futurs élèves intéressés par ${schoolName.trim()}.`,
      region,
      category: 'Orientation',
      futureSchoolName: schoolName.trim(),
    });
    setCreating(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage ?? 'Impossible de créer ce groupe d’orientation.');
      return;
    }

    setSchoolName('');
    setDescription('');
    setShowAddForm(false);
    await loadFutureSchools();
  };

  return (
    <div className="space-y-6">
      {/* Bannière violette avec toque dorée fidèle à la maquette */}
      <div className="rounded-3xl sf-gradient-primary text-white p-6 sm:p-8 sf-card-shadow text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center mx-auto">
          <GraduationCap className="w-9 h-9 text-[#FFD66B]" />
        </div>
        <div className="space-y-1.5 max-w-xl mx-auto">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl">
            Mon futur établissement
          </h2>
          <p className="text-sm text-white/90">
            Découvrez les établissements et prépare ton avenir. Retrouve les élèves qui visent le même lycée ou collège que toi.
          </p>
        </div>

        <div className="max-w-md mx-auto relative pt-1">
          <Search className="w-4 h-4 text-[#655E7A] absolute left-4 top-1/2 -translate-y-1/2 mt-0.5" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un établissement..."
            className="w-full min-h-[44px] rounded-full bg-white text-[#29233A] pl-11 pr-4 text-sm placeholder:text-[#655E7A]/70 focus:outline-none focus:ring-2 focus:ring-[#FFD66B]"
          />
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="min-h-[42px] px-4 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Plus className="w-4 h-4" />
            <span>Créer un groupe d’orientation</span>
          </button>
        </div>
      </div>

      <SupabaseStatusBanner compact />

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl bg-[#F47C98]/15 border border-[#F47C98]/40 px-4 py-3 text-xs font-medium text-[#B4234D] dark:text-[#FF9EB5] flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleCreateFutureSchoolGroup}
          className="rounded-3xl bg-white dark:bg-[#1D1730] p-5 sf-card-shadow border border-[#8650CF]/15 dark:border-white/10 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#29233A] dark:text-white">
              Nouveau groupe « Mon futur établissement »
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              aria-label="Fermer"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#655E7A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="Nom du collège ou lycée visé"
              className="min-h-[42px] rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 text-sm border border-[#8650CF]/15 dark:border-white/10"
            />
            <select
              aria-label="Région de l’établissement"
              value={region}
              onChange={(e) => setRegion(e.target.value as SenegalRegionId)}
              className="min-h-[42px] rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 text-sm border border-[#8650CF]/15 dark:border-white/10"
            >
              {SENEGAL_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Présentation rapide pour les futurs camarades..."
            className="w-full rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 py-2.5 text-sm border border-[#8650CF]/15 dark:border-white/10"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowAddForm(false)}>
              Annuler
            </Button>
            <Button type="submit" size="sm" disabled={creating}>
              {creating ? 'Création...' : 'Créer'}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-10 text-center sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 flex flex-col items-center gap-3">
          <Loader2 className="w-6 h-6 text-[#8650CF] animate-spin" />
          <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
            Chargement des établissements d’orientation...
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-8 sm:p-10 text-center sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-[#8650CF]/12 dark:bg-[#8650CF]/20 text-[#8650CF] dark:text-[#B994F2] flex items-center justify-center mx-auto">
            <GraduationCap className="w-6 h-6" />
          </div>
          <p className="font-display font-bold text-base text-[#29233A] dark:text-white">
            Aucun groupe d’orientation trouvé
          </p>
          <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
            Tu peux créer le premier groupe pour ton futur établissement juste au-dessus.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const busy = busyId === item.id;
            return (
              <article
                key={item.id}
                className="rounded-3xl bg-white dark:bg-[#1D1730] p-5 sf-card-shadow sf-card-interactive border border-[#8650CF]/12 dark:border-white/10 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8650CF] dark:text-[#B994F2]">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {item.city}, {item.regionName}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#29233A] dark:text-white">
                    {item.name}
                  </h3>
                  <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed">
                    {item.description}
                  </p>

                  <div className="pt-1 flex items-center justify-between">
                    <div className="flex -space-x-2">
                      <Avatar
                        name="Awa"
                        src={BRAND_ASSETS.avatarAwa}
                        size="sm"
                        className="ring-2 ring-white dark:ring-[#1D1730]"
                      />
                      <Avatar
                        name="Mamadou"
                        src={BRAND_ASSETS.avatarMamadou}
                        size="sm"
                        className="ring-2 ring-white dark:ring-[#1D1730]"
                      />
                      <Avatar
                        name="Sokhna"
                        src={BRAND_ASSETS.avatarSokhna}
                        size="sm"
                        className="ring-2 ring-white dark:ring-[#1D1730]"
                      />
                    </div>
                    <span className="text-xs font-bold text-[#29233A] dark:text-white tabular-nums">
                      +{item.interestedCount} élèves intéressés
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleToggleJoin(item)}
                  className={`w-full min-h-[44px] rounded-full text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] ${
                    item.joined
                      ? 'bg-[#75D8B2]/20 text-[#15805A] dark:text-[#75D8B2]'
                      : 'bg-[#8650CF] text-white hover:bg-[#6B36B8]'
                  }`}
                >
                  {busy
                    ? 'Mise à jour...'
                    : item.joined
                      ? 'Groupe rejoint · Quitter'
                      : 'Rejoindre le groupe'}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
