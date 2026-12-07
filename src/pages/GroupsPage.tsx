import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Layers, Loader2, Plus, Users, X } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { SegmentedToggle } from '../components/FormFields';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import { BRAND_ASSETS } from '../config/brand';
import { SENEGAL_REGIONS } from '../config/senegal';
import { isSupabaseConfigured } from '../configuration/supabase';
import { supabaseSocialService } from '../services';
import {
  AppRoute,
  AuthSessionUser,
  GroupMemberItem,
  SenegalRegionId,
  StudyGroupItem,
  UserProfile,
} from '../types';

interface GroupsPageProps {
  profile?: UserProfile;
  authUser?: AuthSessionUser | null;
  onNavigate?: (route: AppRoute) => void;
}

export const GroupsPage: React.FC<GroupsPageProps> = ({ profile, authUser, onNavigate }) => {
  const [tab, setTab] = useState<'mine' | 'explore'>('explore');
  const [groups, setGroups] = useState<StudyGroupItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyGroupId, setBusyGroupId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Formulaire de création
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<StudyGroupItem['category']>('Révision');
  const [newRegion, setNewRegion] = useState<SenegalRegionId>(profile?.regionId ?? 'dakar');
  const [newDescription, setNewDescription] = useState('');
  const [creating, setCreating] = useState(false);

  // Modal membres
  const [membersModalGroup, setMembersModalGroup] = useState<StudyGroupItem | null>(null);
  const [members, setMembers] = useState<GroupMemberItem[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [failedGroupImages, setFailedGroupImages] = useState<Record<string, boolean>>({});

  const loadGroups = useCallback(async () => {
    setLoading(true);
    const res = await supabaseSocialService.listGroups();
    setLoading(false);

    if (!res.ok) {
      setErrorMessage(res.errorMessage ?? 'Impossible de charger les groupes.');
      return;
    }
    setGroups(res.data ?? []);
  }, []);

  useEffect(() => {
    void loadGroups();
  }, [loadGroups, authUser?.id]);

  const visibleGroups = useMemo(
    () => groups.filter((g) => (tab === 'mine' ? g.isMember : true)),
    [groups, tab]
  );

  const handleToggleJoin = async (group: StudyGroupItem) => {
    setErrorMessage('');
    if (!isSupabaseConfigured || !authUser) {
      setErrorMessage(
        !isSupabaseConfigured
          ? 'Configuration Supabase en attente : l’adhésion aux groupes nécessite Supabase.'
          : 'Connecte-toi pour rejoindre ou quitter un groupe.'
      );
      return;
    }

    setBusyGroupId(group.id);
    const res = await supabaseSocialService.toggleJoinGroup(group.id, group.isMember);
    setBusyGroupId(null);

    if (!res.ok) {
      setErrorMessage(res.errorMessage ?? 'Impossible de mettre à jour ton adhésion.');
      return;
    }

    setGroups((prev) =>
      prev.map((g) =>
        g.id === group.id
          ? {
              ...g,
              isMember: !g.isMember,
              membersCount: g.isMember ? Math.max(0, g.membersCount - 1) : g.membersCount + 1,
            }
          : g
      )
    );
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!isSupabaseConfigured || !authUser) {
      setErrorMessage(
        !isSupabaseConfigured
          ? 'Configuration Supabase en attente : la création de groupe nécessite Supabase.'
          : 'Connecte-toi pour créer un groupe scolaire.'
      );
      return;
    }

    if (!newName.trim() || !newDescription.trim()) {
      setErrorMessage('Renseigne le nom et la description du groupe.');
      return;
    }

    setCreating(true);
    const res = await supabaseSocialService.createGroup({
      name: newName.trim(),
      description: newDescription.trim(),
      region: newRegion,
      category: newCategory,
    });
    setCreating(false);

    if (!res.ok || !res.data) {
      setErrorMessage(res.errorMessage ?? 'Impossible de créer ce groupe.');
      return;
    }

    setGroups((prev) => [res.data!, ...prev]);
    setNewName('');
    setNewDescription('');
    setShowCreateForm(false);
    setTab('mine');
  };

  const handleOpenMembers = async (group: StudyGroupItem) => {
    setMembersModalGroup(group);
    setLoadingMembers(true);
    const res = await supabaseSocialService.listGroupMembers(group.id);
    setLoadingMembers(false);
    setMembers(res.ok && res.data ? res.data : []);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-2xl text-[#29233A] dark:text-white">
            {tab === 'mine' ? 'Mes groupes' : 'Groupes & Communautés'}
          </h2>
          <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
            Entraide par classe, clubs sportifs et groupes de révision BAC / BFEM.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full sm:w-64">
            <SegmentedToggle
              value={tab}
              onChange={setTab}
              options={[
                { value: 'mine', label: 'Mes groupes' },
                { value: 'explore', label: 'Voir tout' },
              ]}
            />
          </div>
          <Button
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setShowCreateForm((v) => !v)}
          >
            Créer un groupe
          </Button>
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

      {showCreateForm && (
        <form
          onSubmit={handleCreateGroup}
          className="rounded-3xl bg-white dark:bg-[#1D1730] p-5 sf-card-shadow border border-[#8650CF]/15 dark:border-white/10 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#29233A] dark:text-white">
              Nouveau groupe scolaire ou thématique
            </h3>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              aria-label="Fermer le formulaire"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#655E7A] hover:bg-[#F7F1FA] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nom du groupe (ex: Révision BAC S2)"
              className="sm:col-span-1 min-h-[42px] rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 text-sm border border-[#8650CF]/15 dark:border-white/10"
            />
            <select
              aria-label="Catégorie"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as StudyGroupItem['category'])}
              className="min-h-[42px] rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 text-sm border border-[#8650CF]/15 dark:border-white/10"
            >
              <option value="Classe">Classe</option>
              <option value="Révision">Révision</option>
              <option value="Sport">Sport</option>
              <option value="Orientation">Orientation</option>
            </select>
            <select
              aria-label="Région"
              value={newRegion}
              onChange={(e) => setNewRegion(e.target.value as SenegalRegionId)}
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
            required
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            placeholder="Objectif du groupe (entraide devoirs, club sportif, préparation examens...)"
            className="w-full rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] px-3.5 py-2.5 text-sm border border-[#8650CF]/15 dark:border-white/10"
          />

          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowCreateForm(false)}>
              Annuler
            </Button>
            <Button type="submit" size="sm" disabled={creating}>
              {creating ? 'Création...' : 'Créer le groupe'}
            </Button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-10 text-center sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 flex flex-col items-center gap-3">
          <Loader2 className="w-6 h-6 text-[#8650CF] animate-spin" />
          <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
            Chargement des groupes scolaires...
          </p>
        </div>
      ) : visibleGroups.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#1D1730] p-8 sm:p-10 text-center sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-[#8650CF]/12 dark:bg-[#8650CF]/20 text-[#8650CF] dark:text-[#B994F2] flex items-center justify-center mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <p className="font-display font-bold text-base text-[#29233A] dark:text-white">
            {tab === 'mine'
              ? 'Tu n’as encore rejoint aucun groupe'
              : 'Aucun groupe disponible pour le moment'}
          </p>
          <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
            {tab === 'mine'
              ? 'Explore les communautés ou crée le premier groupe de ton établissement.'
              : 'Crée le premier groupe d’entraide de ton école !'}
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleGroups.map((group) => {
            const busy = busyGroupId === group.id;
            const showFallbackBanner = !group.imageUrl || failedGroupImages[group.id];
            return (
              <article
                key={group.id}
                className="rounded-3xl overflow-hidden bg-white dark:bg-[#1D1730] sf-card-shadow sf-card-interactive border border-[#8650CF]/12 dark:border-white/10 flex flex-col justify-between"
              >
                <div>
                  {showFallbackBanner ? (
                    <div className="w-full aspect-[4/3] sf-gradient-hero-wash flex flex-col items-center justify-center gap-1.5 border-b border-[#8650CF]/10 dark:border-white/10">
                      <Layers className="w-8 h-8 text-[#8650CF] dark:text-[#B994F2]" />
                      <span className="text-xs font-bold text-[#655E7A] dark:text-[#B6ACC9]">
                        {group.category}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={group.imageUrl}
                      alt={group.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedGroupImages((prev) => ({ ...prev, [group.id]: true }))
                      }
                      className="w-full aspect-[4/3] object-cover"
                    />
                  )}
                  <div className="p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                      <span className="font-semibold text-[#8650CF] dark:text-[#B994F2]">
                        {group.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleOpenMembers(group)}
                        className="inline-flex items-center gap-1 tabular-nums hover:text-[#8650CF] dark:hover:text-[#B994F2] font-semibold cursor-pointer rounded-md px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
                      >
                        <Users className="w-3.5 h-3.5" />
                        {group.membersCount} membres
                      </button>
                    </div>
                    <h3 className="font-display font-bold text-lg text-[#29233A] dark:text-white">
                      {group.name}
                    </h3>
                    <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed">
                      {group.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleToggleJoin(group)}
                    className={`flex-1 min-h-[44px] rounded-full text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] ${
                      group.isMember
                        ? 'bg-[#F7F1FA] dark:bg-[#261E3D] text-[#8650CF] dark:text-[#B994F2] border border-[#8650CF]/30'
                        : 'bg-[#8650CF] text-white hover:bg-[#6B36B8]'
                    }`}
                  >
                    {busy ? 'Mise à jour...' : group.isMember ? 'Membre · Quitter' : 'Rejoindre'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleOpenMembers(group)}
                    aria-label={`Voir les membres de ${group.name}`}
                    className="min-h-[44px] px-3.5 rounded-full bg-[#F7F1FA] dark:bg-[#261E3D] text-xs font-semibold text-[#29233A] dark:text-white hover:bg-[#8650CF]/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
                  >
                    Membres
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Encart Mon futur établissement fidèle à image_3.jpg (écran 10) */}
      <section className="rounded-3xl bg-white dark:bg-[#1D1730] p-5 sm:p-6 sf-card-shadow border border-[#8650CF]/15 dark:border-white/10 grid md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-5 rounded-2xl overflow-hidden bg-[#FFF9FC] dark:bg-[#261E3D] aspect-video ring-1 ring-[#8650CF]/12 dark:ring-white/10">
          <img
            src={BRAND_ASSETS.feedCourtyard}
            alt="Découvrez les établissements et prépare ton avenir"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="md:col-span-7 space-y-3">
          <h3 className="font-display font-extrabold text-xl text-[#29233A] dark:text-white">
            Mon futur établissement
          </h3>
          <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9] leading-relaxed">
            Découvrez les établissements et prépare ton avenir. Rencontre dès maintenant les élèves qui visent le même lycée ou collège que toi.
          </p>
          <div>
            <Button
              variant="primary"
              size="md"
              onClick={() => onNavigate?.('future-school')}
            >
              Explorer les établissements
            </Button>
          </div>
        </div>
      </section>

      {/* Modal liste des membres */}
      {membersModalGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1D1730] p-6 sf-card-shadow border border-[#8650CF]/15 dark:border-white/10 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-lg text-[#29233A] dark:text-white">
                  Membres · {membersModalGroup.name}
                </h3>
                <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
                  {membersModalGroup.membersCount} participant(s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMembersModalGroup(null)}
                aria-label="Fermer"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[#655E7A] hover:bg-[#8650CF]/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loadingMembers ? (
              <div className="py-6 flex justify-center">
                <Loader2 className="w-5 h-5 text-[#8650CF] animate-spin" />
              </div>
            ) : members.length === 0 ? (
              <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] py-3">
                {!isSupabaseConfigured
                  ? 'La liste détaillée des membres sera chargée automatiquement dès que Supabase sera configuré.'
                  : 'Aucun membre visible pour le moment.'}
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto space-y-2.5">
                {members.map((m) => (
                  <div
                    key={m.userId}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-[#FFF9FC] dark:bg-[#261E3D] p-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={m.fullName} src={m.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#29233A] dark:text-white truncate">
                          {m.fullName}
                        </p>
                        <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9] truncate">
                          {m.declaredSchoolName}
                        </p>
                      </div>
                    </div>
                    {m.role === 'admin' && (
                      <span className="text-[11px] font-bold text-[#8650CF] bg-[#8650CF]/12 px-2.5 py-1 rounded-full shrink-0">
                        Créateur
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
